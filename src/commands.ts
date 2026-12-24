import { CATALOGS, type Control, type EnumControl, type NumberControl, type SwitchControl } from './controls.js'
import type { AjaHttp } from './http.js'
import type { Model } from './models.js'

export const MODE_PARAM = 'eParamID_FS4Mode'
export const FRAME_RATE_PARAM = 'eParamID_FrameRateMode'
const FOUR_CHANNEL_MODE = '1'

export type SwitchState = 'on' | 'off' | 'toggle'

export interface ControlTarget {
	channel: string
	part?: string
}

export function videoInputParam(channel: number | string): string {
	return `eParamID_Vid${channel}VideoInput`
}

/** Sends commands to one device. Every method throws when the device did not take the value */
export class DeviceCommands {
	readonly #http: AjaHttp
	readonly #model: Model
	readonly #onConfirmed: (id: string, raw: string) => void

	constructor(http: AjaHttp, model: Model, onConfirmed: (id: string, raw: string) => void) {
		this.#http = http
		this.#model = model
		this.#onConfirmed = onConfirmed
	}

	async setChoice(control: EnumControl, target: ControlTarget, value: number): Promise<void> {
		const isAvailable = control.isAvailable?.(Number(target.channel), value) ?? true
		if (!(value in control.choices) || !isAvailable) throw new Error(`invalid value "${value}"`)
		await this.#assertFourChannelMode()
		const { id, bank } = await this.#resolveParam(control, target)
		const allowed =
			control.storage === 'frameRateBank' ? CATALOGS[this.#model].frameRateBanks[bank]?.formats : undefined
		if (allowed && !(value in allowed)) {
			throw new Error(`${control.choices[value]} is not available in the current frame rate mode`)
		}
		await this.setAndVerify(id, value)
	}

	async setNumber(control: NumberControl, target: ControlTarget, shownValue: number): Promise<void> {
		const raw = Math.round(shownValue * control.scale)
		const isInRange = raw >= control.min && raw <= control.max
		if (!isInRange) throw new Error(`invalid value "${shownValue}"`)
		await this.#assertFourChannelMode()
		const { id } = await this.#resolveParam(control, target)
		await this.setAndVerify(id, raw)
	}

	async setSwitch(control: SwitchControl, target: ControlTarget, state: SwitchState): Promise<void> {
		await this.#assertFourChannelMode()
		const { id } = await this.#resolveParam(control, target)
		const turnOn = state === 'toggle' ? Number(await this.#http.get(id)) !== control.on : state === 'on'
		await this.setAndVerify(id, turnOn ? control.on : 0)
	}

	async setAndVerify(id: string, value: number): Promise<void> {
		const reported = await this.#http.set(id, String(value))
		this.#onConfirmed(id, reported)
		if (Number(reported) !== value) throw new Error(`${id}: sent ${value}, but the device reports ${reported}`)
	}

	/** For parameters that start something instead of holding a value, so there is nothing to compare */
	async trigger(id: string, value: number | string): Promise<void> {
		await this.#http.set(id, String(value))
	}

	/** In 4K mode these devices use a separate set of parameters, and Vid1-4 would not control the output */
	async #assertFourChannelMode(): Promise<void> {
		if (!CATALOGS[this.#model].hasHdr) return
		const mode = await this.#http.get(MODE_PARAM)
		if (mode !== FOUR_CHANNEL_MODE) throw new Error('only available in HD/SD Four Channel mode')
	}

	async #resolveParam(control: Control, target: ControlTarget): Promise<{ id: string; bank: number }> {
		const { inputBankSuffixes, frameRateBanks } = CATALOGS[this.#model]
		const base = control.param.replace('{ch}', target.channel).replace('{part}', target.part ?? '')
		if (control.storage === 'direct') return { id: base, bank: 0 }

		const isInputBank = control.storage === 'inputBank'
		const bank = Number(await this.#http.get(isInputBank ? videoInputParam(target.channel) : FRAME_RATE_PARAM))
		const suffix = isInputBank ? inputBankSuffixes[bank] : frameRateBanks[bank]?.suffix
		if (suffix === undefined) throw new Error(`${base}: no memory known for selection ${bank}`)
		return { id: `${base}${suffix}`, bank }
	}
}
