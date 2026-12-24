const REQUEST_TIMEOUT_MS = 3000
const EVENTS_TIMEOUT_MS = 30000

export interface ParamChange {
	id: string
	/** Raw number, as text */
	raw: string
	text: string
}

export interface DeviceSession {
	connectionId: string
	params: ReadonlyMap<string, string>
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toText(value: unknown): string | undefined {
	return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined
}

function parseSnapshot(events: unknown): Map<string, string> {
	const params = new Map<string, string>()
	if (!Array.isArray(events)) return params
	for (const [id, value] of events.filter(isRecord).flatMap((event) => Object.entries(event))) {
		const text = toText(value)
		if (text !== undefined) params.set(id, text)
	}
	return params
}

function parseChange(event: unknown): ParamChange[] {
	if (!isRecord(event)) return []
	const id = toText(event.param_id)
	if (id === undefined) return []
	const raw = toText(event.int_value) ?? ''
	return [{ id, raw, text: toText(event.str_value) ?? raw }]
}

/**
 * Client for the HTTP interface used by the device's own web page.
 * Beware that writes are also GET requests, so they are never retried.
 */
export class AjaHttp {
	readonly #baseUrl: string

	constructor(host: string, port: number) {
		this.#baseUrl = `http://${host}:${port}`
	}

	async get(id: string, signal?: AbortSignal): Promise<string> {
		return this.#requestParam({ action: 'get', paramid: id, configid: '0' }, signal)
	}

	/** Returns the value the device reports after the write */
	async set(id: string, value: string): Promise<string> {
		return this.#requestParam({ action: 'set', paramid: id, value, configid: '0' })
	}

	async openSession(signal: AbortSignal): Promise<DeviceSession> {
		const body = await this.#request({ action: 'connect' }, REQUEST_TIMEOUT_MS, signal)
		const connectionId = isRecord(body) ? toText(body.connectionid) : undefined
		if (!isRecord(body) || !connectionId) throw new Error('open event session: no connection ID in the response')
		return { connectionId, params: parseSnapshot(body.configevents) }
	}

	/** Long poll. Resolves to undefined when the device stayed quiet until the timeout */
	async waitForChanges(connectionId: string, signal: AbortSignal): Promise<ParamChange[] | undefined> {
		try {
			const query = { action: 'wait_for_config_events', connectionid: connectionId }
			const body = await this.#request(query, EVENTS_TIMEOUT_MS, signal)
			if (!Array.isArray(body)) throw new Error('wait for events: session is no longer valid')
			return body.flatMap(parseChange)
		} catch (error) {
			if (error instanceof Error && error.name === 'TimeoutError') return undefined
			throw error
		}
	}

	async #requestParam(query: Record<string, string>, signal?: AbortSignal): Promise<string> {
		const body = await this.#request(query, REQUEST_TIMEOUT_MS, signal)
		const value = isRecord(body) ? toText(body.value) : undefined
		if (!isRecord(body) || value === undefined) throw new ParamError(`${query.paramid}: not available on this device`)
		if (body.name !== undefined && body.name !== query.paramid) {
			throw new ParamError(`${query.paramid}: device answered for ${String(toText(body.name))}`)
		}
		return value
	}

	async #request(query: Record<string, string>, timeoutMs: number, signal?: AbortSignal): Promise<unknown> {
		const timeout = AbortSignal.timeout(timeoutMs)
		const response = await fetch(`${this.#baseUrl}/config?${new URLSearchParams(query).toString()}`, {
			redirect: 'error',
			signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
		})
		if (!response.ok) throw new Error(`HTTP ${response.status} from the device`)
		return response.json()
	}
}

/** The device is reachable, but it refused or does not know this parameter */
export class ParamError extends Error {}
