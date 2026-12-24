import { createServer, type Server, type ServerResponse } from 'node:http'

/** Speaks the protocol observed on real FS4 units: GET requests to /config, with a long poll for events */
export class FakeDevice {
	readonly params: Map<string, string>
	readonly writes: Array<[string, string]> = []
	/** Parameters that accept writes, but keep their value */
	readonly readOnly = new Set<string>()
	readonly #server: Server
	#waiting: ServerResponse[] = []
	#sessions = 0

	private constructor(params: Record<string, string>) {
		this.params = new Map(Object.entries(params))
		this.#server = createServer((request, response) => {
			const query = new URL(request.url ?? '/', 'http://fake').searchParams
			this.#answer(query, response)
		})
	}

	static async start(params: Record<string, string>): Promise<FakeDevice> {
		const device = new FakeDevice(params)
		await device.listen(0)
		return device
	}

	get port(): number {
		const address = this.#server.address()
		if (address === null || typeof address === 'string') throw new Error('fake device is not listening')
		return address.port
	}

	async listen(port: number): Promise<void> {
		return new Promise((resolve) => this.#server.listen(port, '127.0.0.1', resolve))
	}

	async stop(): Promise<void> {
		return new Promise((resolve) => {
			this.#server.close(() => resolve())
			this.#server.closeAllConnections()
			this.#waiting = []
		})
	}

	/**
	 * Someone else changed a value, for example on the web page.
	 * The event is lost when nobody is polling, which is the worst case for the module.
	 */
	change(id: string, value: string): void {
		this.params.set(id, value)
		const waiting = this.#waiting
		this.#waiting = []
		for (const response of waiting) {
			send(response, [{ param_id: id, param_type: '11', int_value: value, str_value: value }])
		}
	}

	get waitingPolls(): number {
		return this.#waiting.length
	}

	#answer(query: URLSearchParams, response: ServerResponse): void {
		const id = query.get('paramid') ?? ''
		switch (query.get('action')) {
			case 'connect':
				this.#sessions++
				send(response, {
					connectionid: String(this.#sessions),
					// The real snapshot leaves out the values that are not persistent
					configevents: [Object.fromEntries([...this.params].filter(([key]) => !key.includes('Detected')))],
				})
				return
			case 'wait_for_config_events':
				this.#waiting.push(response)
				return
			case 'set':
				this.#write(id, query.get('value') ?? '')
				this.#sendParam(id, response)
				return
			default:
				this.#sendParam(id, response)
		}
	}

	#write(id: string, value: string): void {
		this.writes.push([id, value])
		if (this.params.has(id) && !this.readOnly.has(id)) this.change(id, value)
	}

	#sendParam(id: string, response: ServerResponse): void {
		const value = this.params.get(id)
		send(response, value === undefined ? {} : { paramid: '1', name: id, value, value_name: value })
	}
}

function send(response: ServerResponse, body: unknown): void {
	response.setHeader('Content-Type', 'text/javascript; charset=UTF-8')
	response.end(JSON.stringify(body))
}
