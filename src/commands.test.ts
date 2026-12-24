import { afterEach, describe, expect, it } from 'vitest'
import { DeviceCommands } from './commands.js'
import { CATALOGS, type Control } from './controls.js'
import { FakeDevice } from './fakeDevice.testkit.js'
import { AjaHttp } from './http.js'
import type { Model } from './models.js'

let device: FakeDevice | undefined

afterEach(async () => device?.stop())

async function connectTo(model: Model, params: Record<string, string>) {
	device = await FakeDevice.start(params)
	const confirmed: Array<[string, string]> = []
	const http = new AjaHttp('127.0.0.1', device.port)
	return { device, confirmed, commands: new DeviceCommands(http, model, (id, raw) => confirmed.push([id, raw])) }
}

function find<K extends Control['kind']>(model: Model, kind: K, id: string): Extract<Control, { kind: K }> {
	const isMatch = (control: Control): control is Extract<Control, { kind: K }> =>
		control.id === id && control.kind === kind
	const control = CATALOGS[model].controls.find(isMatch)
	if (!control) throw new Error(`no ${kind} control ${id}`)
	return control
}

describe('DeviceCommands', () => {
	it.each([
		{ model: 'FS4', input: '3', param: 'eParamID_Vid4YUVProcAmpGainSDI4' },
		{ model: 'FS4', input: '4', param: 'eParamID_Vid4YUVProcAmpGainSDI1_2_DualLink' },
		{ model: 'FS4', input: '6', param: 'eParamID_Vid4YUVProcAmpGainSDI5' },
		{ model: 'FS2', input: '6', param: 'eParamID_Vid4YUVProcAmpGain_HDMI' },
	] as const)('writes the ProcAmp memory of input $input on the $model', async ({ model, input, param }) => {
		const { device, commands } = await connectTo(model, {
			eParamID_FS4Mode: '1',
			eParamID_Vid4VideoInput: input,
			[param]: '100',
		})
		await commands.setNumber(find(model, 'number', 'procAmpGain'), { channel: '4' }, 1.01)
		expect(device.writes).toEqual([[param, '101']])
	})

	it('writes the output format of the current frame rate mode', async () => {
		const { device, commands } = await connectTo('FS2', {
			eParamID_FrameRateMode: '0',
			eParamID_Vid1OutputFormat_5923: '3',
		})
		const format = find('FS2', 'enum', 'outputFormat')
		await commands.setChoice(format, { channel: '1' }, 20)
		await expect(commands.setChoice(format, { channel: '1' }, 19)).rejects.toThrow('1080i50 is not available')
		expect(device.writes).toEqual([['eParamID_Vid1OutputFormat_5923', '20']])
	})

	it('toggles from the state of the device, not from a local guess', async () => {
		const { device, commands } = await connectTo('FS2', { eParamID_Vid1VideoOutputMode: '4' })
		const testPattern = find('FS2', 'switch', 'testPattern')
		await commands.setSwitch(testPattern, { channel: '1' }, 'toggle')
		await commands.setSwitch(testPattern, { channel: '1' }, 'toggle')
		expect(device.writes.map(([, value]) => value)).toEqual(['0', '4'])
	})

	it('sends nothing to a channel while the device is in 4K mode', async () => {
		const { device, commands } = await connectTo('FS4', {
			eParamID_FS4Mode: '2',
			eParamID_Vid1FreezeOutput: '0',
		})
		const freeze = find('FS4', 'switch', 'freezeOutput')
		await expect(commands.setSwitch(freeze, { channel: '1' }, 'on')).rejects.toThrow('Four Channel')
		expect(device.writes).toEqual([])
	})

	it('refuses a channel as its own background', async () => {
		const { device, commands } = await connectTo('FS4', {
			eParamID_FS4Mode: '1',
			eParamID_Vid2BackgroundFill: '0',
		})
		const fill = find('FS4', 'enum', 'backgroundFill')
		await expect(commands.setChoice(fill, { channel: '2' }, 3)).rejects.toThrow('invalid value')
		await commands.setChoice(fill, { channel: '2' }, 2)
		expect(device.writes).toEqual([['eParamID_Vid2BackgroundFill', '2']])
	})

	it.each([Number.NaN, 1.51, -0.01])('sends nothing for the invalid number %s', async (value) => {
		const { device, commands } = await connectTo('FS2', { eParamID_Vid1VideoInput: '0' })
		const gain = find('FS2', 'number', 'procAmpGain')
		await expect(commands.setNumber(gain, { channel: '1' }, value)).rejects.toThrow('invalid value')
		expect(device.writes).toEqual([])
	})

	it('reports a value the device did not take', async () => {
		const { device, confirmed, commands } = await connectTo('FS2', { eParamID_GenlockSource: '0' })
		device.readOnly.add('eParamID_GenlockSource')
		await expect(commands.setAndVerify('eParamID_GenlockSource', 3)).rejects.toThrow('sent 3, but the device reports 0')
		expect(confirmed).toEqual([['eParamID_GenlockSource', '0']])
	})

	it('reports a parameter the device does not have', async () => {
		const { commands } = await connectTo('FS2', {})
		await expect(commands.setAndVerify('eParamID_Missing', 1)).rejects.toThrow('not available on this device')
	})
})
