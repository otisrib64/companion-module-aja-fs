import { setTimeout as sleep } from 'node:timers/promises'
import { type AjaHttp, type ParamChange, ParamError } from './http.js'

const PRODUCT_ID_PARAM = 'eParamID_ProductID'
const HEARTBEAT_MS = 5000
/** Running timecode makes every poll answer at once, so leave the device some time to breathe */
const POLL_GAP_MS = 100
const RESYNC_MS = 60000
const MIN_RETRY_MS = 1000
const MAX_RETRY_MS = 30000

export interface TrackedParam {
	id: string
	isText: boolean
}

export interface SessionListener {
	/** Decides which parameters to follow. Throwing rejects the device */
	onIdentified: (productId: string) => readonly TrackedParam[]
	onOnline: (values: ReadonlyMap<string, string>) => void
	onChanged: (values: ReadonlyMap<string, string>) => void
	onOffline: (error: Error) => void
}

function describeError(error: unknown): Error {
	if (!(error instanceof Error)) return new Error(String(error))
	if (error.name === 'TimeoutError') return new Error('Device did not answer in time')
	// fetch() hides the useful part ("ECONNREFUSED ...") in the cause
	return error.cause instanceof Error && error.cause.message ? error.cause : error
}

/** Keeps the module in sync with the device until the signal is aborted */
export async function runSession(
	http: AjaHttp,
	listener: SessionListener,
	signal: AbortSignal,
	resyncMs = RESYNC_MS,
): Promise<void> {
	let retryMs = MIN_RETRY_MS
	const onOnline = (values: ReadonlyMap<string, string>): void => {
		retryMs = MIN_RETRY_MS
		listener.onOnline(values)
	}

	while (!signal.aborted) {
		const attempt = new AbortController()
		try {
			await followDevice({
				http,
				listener: { ...listener, onOnline },
				signal: AbortSignal.any([signal, attempt.signal]),
				resyncMs,
			})
		} catch (error) {
			if (signal.aborted) return
			listener.onOffline(describeError(error))
		} finally {
			attempt.abort()
		}
		await sleep(retryMs, undefined, { signal }).catch(() => undefined)
		retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
	}
}

interface SessionOptions {
	http: AjaHttp
	listener: SessionListener
	signal: AbortSignal
	resyncMs: number
}

/** Only returns by throwing, when the connection is lost or aborted */
async function followDevice(options: SessionOptions): Promise<void> {
	const { http, listener, signal } = options
	const tracked = listener.onIdentified(await http.get(PRODUCT_ID_PARAM, signal))
	const { connectionId, params } = await http.openSession(signal)
	const known = tracked.flatMap(({ id }) => {
		const value = params.get(id)
		return value === undefined ? [] : [[id, value] as const]
	})
	const missing = tracked.filter(({ id }) => !params.has(id))
	const fetched = await readAll(http, missing, signal)
	signal.throwIfAborted()
	listener.onOnline(new Map([...known, ...fetched]))

	await Promise.all([
		followChanges(options, tracked, connectionId),
		watchHeartbeat(http, signal),
		resync(options, tracked),
	])
}

async function followChanges(
	{ http, listener, signal }: SessionOptions,
	tracked: readonly TrackedParam[],
	connectionId: string,
): Promise<never> {
	const trackedById = new Map(tracked.map((param) => [param.id, param]))
	const toEntry = (change: ParamChange): Array<[string, string]> => {
		const param = trackedById.get(change.id)
		return param ? [[change.id, param.isText ? change.text : change.raw]] : []
	}

	for (;;) {
		const changes = await http.waitForChanges(connectionId, signal)
		const values = new Map((changes ?? []).flatMap(toEntry))
		signal.throwIfAborted()
		if (values.size > 0) listener.onChanged(values)
		await sleep(POLL_GAP_MS, undefined, { signal })
	}
}

/** Safety net for events that got lost between two polls */
async function resync(
	{ http, listener, signal, resyncMs }: SessionOptions,
	tracked: readonly TrackedParam[],
): Promise<never> {
	for (;;) {
		await sleep(resyncMs, undefined, { signal })
		const values = await readAll(http, tracked, signal)
		signal.throwIfAborted()
		listener.onChanged(values)
	}
}

/** The long poll alone would take too long to notice an unplugged device */
async function watchHeartbeat(http: AjaHttp, signal: AbortSignal): Promise<never> {
	for (;;) {
		await sleep(HEARTBEAT_MS, undefined, { signal })
		await http.get(PRODUCT_ID_PARAM, signal)
	}
}

/** One request at a time: this is a small embedded web server */
async function readAll(
	http: AjaHttp,
	params: readonly TrackedParam[],
	signal: AbortSignal,
): Promise<Map<string, string>> {
	const values = new Map<string, string>()
	for (const { id } of params) {
		try {
			values.set(id, await http.get(id, signal))
		} catch (error) {
			// Not every firmware has every parameter
			if (!(error instanceof ParamError)) throw error
		}
	}
	return values
}
