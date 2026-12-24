import type {
	CompanionActionDefinition,
	CompanionActionDefinitions,
	CompanionOptionValues,
	SomeCompanionActionInputField,
} from '@companion-module/base'
import { channelChoices, firstId, numberedChoices, toChoices } from './choices.js'
import type { ControlTarget, DeviceCommands, SwitchState } from './commands.js'
import { CATALOGS, type Control } from './controls.js'
import type { Model } from './models.js'
import { AUDIO_OUTPUT_SOURCES } from './tables.js'

export type RunCommand = (name: string, command: (device: DeviceCommands) => Promise<void>) => Promise<void>

const PRESET_COUNT = 40
const AUDIO_CHANNELS = 16
const MADI_CHANNELS = 64
const SWITCH_STATES: SwitchState[] = ['on', 'off', 'toggle']
const PARAM_ID_PATTERN = /^eParamID_\w+$/

const AUDIO_SOURCE_CHANNELS = [
	...Array.from({ length: 8 }, (_, index) => ({ label: `SDI${index + 1}`, count: AUDIO_CHANNELS })),
	{ label: 'AES', count: AUDIO_CHANNELS },
	{ label: 'MADIBNC', count: MADI_CHANNELS },
	{ label: 'MADIFIB', count: MADI_CHANNELS },
]
	.flatMap(({ label, count }) => Array.from({ length: count }, (_, index) => `${label} Ch ${index + 1}`))
	.concat('MixDown 1 L', 'MixDown 1 R', 'MixDown 2 L', 'MixDown 2 R')
	.map((label, id) => ({ id, label }))
	.concat({ id: 280, label: 'Sig Gen 1KHz' }, { id: 281, label: 'Sig Gen 400Hz' }, { id: 282, label: 'Mute' })

function valueField(control: Control): SomeCompanionActionInputField {
	if (control.kind === 'number') {
		return {
			id: 'value',
			type: 'number',
			label: 'Value',
			min: control.min / control.scale,
			max: control.max / control.scale,
			step: control.step / control.scale,
			default: control.default / control.scale,
			required: true,
		}
	}
	if (control.kind === 'switch') {
		const choices = [
			{ id: 'on', label: 'On' },
			{ id: 'off', label: 'Off' },
			{ id: 'toggle', label: 'Toggle' },
		]
		return { id: 'value', type: 'dropdown', label: 'State', choices, default: 'on' }
	}
	const choices = toChoices(control.choices)
	return { id: 'value', type: 'dropdown', label: 'Value', choices, default: firstId(choices) }
}

async function applyControl(device: DeviceCommands, control: Control, options: CompanionOptionValues): Promise<void> {
	const target: ControlTarget = { channel: String(options.channel), part: options.part?.toString() }
	if (control.kind === 'number') return device.setNumber(control, target, Number(options.value))
	if (control.kind === 'enum') return device.setChoice(control, target, Number(options.value))

	const state = SWITCH_STATES.find((candidate) => candidate === options.value)
	if (!state) throw new Error(`invalid state "${String(options.value)}"`)
	return device.setSwitch(control, target, state)
}

function controlAction(model: Model, control: Control, run: RunCommand): CompanionActionDefinition {
	const parts = Object.entries(control.parts ?? {}).map(([id, label]) => ({ id, label }))
	const partField: SomeCompanionActionInputField = {
		id: 'part',
		type: 'dropdown',
		label: 'Component',
		choices: parts,
		default: firstId(parts),
	}
	return {
		name: control.name,
		options: [
			{ id: 'channel', type: 'dropdown', label: 'Channel', choices: channelChoices(model), default: 1 },
			...(parts.length > 0 ? [partField] : []),
			valueField(control),
		],
		callback: async ({ options }) => run(control.name, async (device) => applyControl(device, control, options)),
	}
}

/** These IDs and options come from v0.1: changing them would break existing buttons */
function audioActions(run: RunCommand): CompanionActionDefinitions {
	const outputs = numberedChoices('Output', 4)
	return {
		set_audio_output: {
			name: 'Set Audio Output',
			options: [
				{ id: 'mode', type: 'dropdown', label: 'Source', default: 18, choices: toChoices(AUDIO_OUTPUT_SOURCES) },
				{ id: 'output', type: 'dropdown', label: 'Output', default: 1, choices: outputs },
			],
			callback: async ({ options }) =>
				run('Set Audio Output', async (device) =>
					device.setAndVerify(`eParamID_AudioOutputSelect_Vid${Number(options.output)}Embed`, Number(options.mode)),
				),
		},
		set_audio_embed_map: {
			name: 'Set Audio Embed Map',
			options: [
				{
					id: 'sourceChannel',
					type: 'dropdown',
					label: 'Source Channel',
					default: 0,
					choices: AUDIO_SOURCE_CHANNELS,
				},
				{ id: 'output', type: 'dropdown', label: 'Output Port', default: 1, choices: outputs },
				{
					id: 'outputChannel',
					type: 'dropdown',
					label: 'Output Channel',
					default: 1,
					choices: numberedChoices('Channel', AUDIO_CHANNELS),
				},
			],
			callback: async ({ options }) =>
				run('Set Audio Embed Map', async (device) =>
					device.setAndVerify(
						`eParamID_AudioOutputCh${Number(options.outputChannel)}_SDI${Number(options.output)}`,
						Number(options.sourceChannel),
					),
				),
		},
	}
}

function deviceActions(model: Model, run: RunCommand): CompanionActionDefinitions {
	const genlockSources = toChoices(CATALOGS[model].genlockSources)
	const presetField: SomeCompanionActionInputField = {
		id: 'preset',
		type: 'number',
		label: 'Preset Number',
		min: 1,
		max: PRESET_COUNT,
		default: 1,
		required: true,
	}
	return {
		recallPreset: {
			name: 'Recall Preset',
			options: [presetField],
			callback: async ({ options }) =>
				run('Recall Preset', async (device) =>
					device.trigger('eParamID_RegisterRecall', parsePresetNumber(options.preset)),
				),
		},
		savePreset: {
			name: 'Save Preset (overwrites)',
			options: [presetField],
			callback: async ({ options }) =>
				run('Save Preset', async (device) =>
					device.trigger('eParamID_RegisterSave', parsePresetNumber(options.preset)),
				),
		},
		genlockSource: {
			name: 'Genlock Source',
			options: [
				{ id: 'source', type: 'dropdown', label: 'Source', choices: genlockSources, default: firstId(genlockSources) },
			],
			callback: async ({ options }) =>
				run('Genlock Source', async (device) => device.setAndVerify('eParamID_GenlockSource', Number(options.source))),
		},
		setParameter: {
			name: 'Set Parameter (advanced)',
			description: 'Writes any parameter of the device without checks. IDs are listed at http://<device>/descriptors',
			options: [
				{ id: 'paramId', type: 'textinput', label: 'Parameter ID', default: '' },
				{ id: 'value', type: 'textinput', label: 'Raw Value', default: '' },
			],
			callback: async ({ options }) =>
				run('Set Parameter', async (device) => {
					const id = String(options.paramId).trim()
					const value = String(options.value).trim()
					if (!PARAM_ID_PATTERN.test(id) || value === '') throw new Error('invalid parameter ID or value')
					await device.trigger(id, value)
				}),
		},
	}
}

function parsePresetNumber(value: unknown): number {
	const preset = Number(value)
	const isValid = Number.isInteger(preset) && preset >= 1 && preset <= PRESET_COUNT
	if (!isValid) throw new Error(`invalid preset "${String(value)}"`)
	return preset
}

function hdrActions(model: Model, run: RunCommand): CompanionActionDefinitions {
	return {
		resetHdrColor: {
			name: 'Reset HDR Color',
			options: [{ id: 'channel', type: 'dropdown', label: 'Channel', choices: channelChoices(model), default: 1 }],
			callback: async ({ options }) =>
				run('Reset HDR Color', async (device) =>
					device.trigger(`eParamID_Vid${Number(options.channel)}ColorHDRReset`, 1),
				),
		},
	}
}

export function actionDefinitions(model: Model, run: RunCommand): CompanionActionDefinitions {
	const { controls, hasAudioRouting, hasHdr } = CATALOGS[model]
	return {
		...deviceActions(model, run),
		...Object.fromEntries(controls.map((control) => [control.id, controlAction(model, control, run)])),
		...(hasHdr ? hdrActions(model, run) : {}),
		...(hasAudioRouting ? audioActions(run) : {}),
	}
}
