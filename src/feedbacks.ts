import {
	combineRgb,
	type CompanionFeedbackDefinitions,
	type CompanionOptionValues,
	type SomeCompanionFeedbackInputField,
} from '@companion-module/base'
import { channelChoices, firstId, numberedChoices, toChoices } from './choices.js'
import { videoInputParam } from './commands.js'
import { CATALOGS } from './controls.js'
import type { Model } from './models.js'

const WHITE = combineRgb(255, 255, 255)
const GREEN = { bgcolor: combineRgb(0, 128, 0), color: WHITE }
const RED = { bgcolor: combineRgb(180, 0, 0), color: WHITE }
const BLUE = { bgcolor: combineRgb(0, 0, 200), color: WHITE }

export interface FeedbackSource {
	isOnline: () => boolean
	/** Raw value, or undefined while unknown or offline */
	read: (param: string) => string | undefined
}

export function feedbackDefinitions(model: Model, source: FeedbackSource): CompanionFeedbackDefinitions {
	const { controls, genlockSources, noSignalFormats, sdiInputCount } = CATALOGS[model]
	const videoInput = controls.find((control) => control.id === 'videoInput')
	const videoInputs = toChoices(videoInput?.kind === 'enum' ? videoInput.choices : {})
	const genlockChoices = toChoices(genlockSources)
	const channel: SomeCompanionFeedbackInputField = {
		id: 'channel',
		type: 'dropdown',
		label: 'Channel',
		choices: channelChoices(model),
		default: 1,
	}

	const isValue = (param: string, expected: unknown): boolean => source.read(param) === String(expected)
	const hasSignal = (param: string): boolean => {
		const format = source.read(param)
		return format !== undefined && !noSignalFormats.includes(Number(format))
	}
	const channelParam = (options: CompanionOptionValues, suffix: string): string =>
		`eParamID_Vid${Number(options.channel)}${suffix}`

	const sdiFeedback: CompanionFeedbackDefinitions = {
		sdiInputDetected: {
			type: 'boolean',
			name: 'SDI Input: Signal Detected',
			defaultStyle: GREEN,
			options: [
				{ id: 'sdi', type: 'dropdown', label: 'SDI Input', choices: numberedChoices('SDI', sdiInputCount), default: 1 },
			],
			callback: ({ options }) => hasSignal(`eParamID_SDI${Number(options.sdi)}DetectedInputFormat`),
		},
	}

	return {
		connectionStatus: {
			type: 'boolean',
			name: 'Device Connected',
			defaultStyle: GREEN,
			options: [],
			callback: () => source.isOnline(),
		},
		channelSignal: {
			type: 'boolean',
			name: 'Channel: Signal Detected',
			defaultStyle: GREEN,
			options: [channel],
			callback: ({ options }) => hasSignal(channelParam(options, 'DetectedInputFormat')),
		},
		videoInput: {
			type: 'boolean',
			name: 'Channel: Video Input Selected',
			defaultStyle: GREEN,
			options: [
				channel,
				{ id: 'input', type: 'dropdown', label: 'Input', choices: videoInputs, default: firstId(videoInputs) },
			],
			callback: ({ options }) => isValue(videoInputParam(Number(options.channel)), options.input),
		},
		channelFrozen: {
			type: 'boolean',
			name: 'Channel: Output Frozen',
			defaultStyle: BLUE,
			options: [channel],
			callback: ({ options }) => isValue(channelParam(options, 'FreezeOutput'), 1),
		},
		testPattern: {
			type: 'boolean',
			name: 'Channel: Test Pattern On',
			defaultStyle: RED,
			options: [channel],
			callback: ({ options }) => isValue(channelParam(options, 'VideoOutputMode'), 4),
		},
		genlockSource: {
			type: 'boolean',
			name: 'Genlock Source Selected',
			defaultStyle: GREEN,
			options: [
				{ id: 'source', type: 'dropdown', label: 'Source', choices: genlockChoices, default: firstId(genlockChoices) },
			],
			callback: ({ options }) => isValue('eParamID_GenlockSource', options.source),
		},
		...(sdiInputCount > 0 ? sdiFeedback : {}),
	}
}
