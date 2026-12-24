import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeDevice } from './fakeDevice.testkit.js'
import { AjaHttp } from './http.js'
import { runSession, type SessionListener } from './session.js'

const FREEZE = 'eParamID_Vid1FreezeOutput'
const DETECTED = 'eParamID_Vid1DetectedInputFormat'

let device: FakeDevice
let session: AbortController
let state: Map<string, string>
let log: string[]

beforeEach(async () => {
	device = await FakeDevice.start({ eParamID_ProductID: 'SATO', [FREEZE]: '0', [DETECTED]: '20' })
	session = new AbortController()
	state = new Map()
	log = []
})

afterEach(async () => {
	session.abort()
	await device.stop()
})

async function follow(overrides: Partial<SessionListener> = {}, resyncMs?: number): Promise<void> {
	const merge = (values: ReadonlyMap<string, string>): void => values.forEach((value, id) => state.set(id, value))
	const listener: SessionListener = {
		onIdentified: () => [FREEZE, DETECTED, 'eParamID_NotInThisFirmware'].map((id) => ({ id, isText: false })),
		onOnline: (values) => {
			log.push('online')
			merge(values)
		},
		onChanged: merge,
		onOffline: (error) => log.push(`offline: ${error.message}`),
		...overrides,
	}
	return runSession(new AjaHttp('127.0.0.1', device.port), listener, session.signal, resyncMs)
}

const untilPolling = async (): Promise<void> => vi.waitFor(() => expect(device.waitingPolls).toBe(1))

describe('runSession', () => {
	it('starts with the snapshot plus the values the snapshot leaves out', async () => {
		void follow()
		await untilPolling()
		expect(Object.fromEntries(state)).toEqual({ [FREEZE]: '0', [DETECTED]: '20' })
	})

	it('follows changes made outside Companion', async () => {
		void follow()
		await untilPolling()
		device.change(FREEZE, '1')
		await vi.waitFor(() => expect(state.get(FREEZE)).toBe('1'))
	})

	it('recovers a change whose event was lost', async () => {
		void follow({}, 50)
		await untilPolling()
		device.params.set(FREEZE, '1')
		await vi.waitFor(() => expect(state.get(FREEZE)).toBe('1'))
	})

	it('goes offline when the device disappears and comes back by itself', async () => {
		const { port } = device
		void follow()
		await untilPolling()
		await device.stop()
		await vi.waitFor(() => expect(log[1]).toMatch(/^offline/))
		device.params.set(FREEZE, '1')
		await device.listen(port)
		await vi.waitFor(() => expect(log.at(-1)).toBe('online'), 5000)
		expect(state.get(FREEZE)).toBe('1')
	})

	it('goes offline when the device is rejected', async () => {
		void follow({
			onIdentified: () => {
				throw new Error('wrong model')
			},
		})
		await vi.waitFor(() => expect(log).toEqual(['offline: wrong model']))
	})

	it('ends silently when aborted', async () => {
		const running = follow()
		await untilPolling()
		session.abort()
		await running
		expect(log).toEqual(['online'])
	})
})
