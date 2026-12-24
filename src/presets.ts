import {
	combineRgb,
	type CompanionButtonPresetDefinition,
	type CompanionOptionValues,
	type CompanionPresetDefinitions,
} from '@companion-module/base'
import { channelChoices, numberedChoices, toChoices } from './choices.js'
import { CATALOGS } from './controls.js'
import type { Model } from './models.js'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)
const GREEN = combineRgb(0, 128, 0)
const RED = combineRgb(180, 0, 0)
const BLUE = combineRgb(0, 0, 200)
const PRESET_BUTTON_COUNT = 10

interface ButtonSpec {
	category: string
	name: string
	text: string
	bgcolor?: number
	action?: { id: string; options: CompanionOptionValues }
	feedback?: { id: string; options: CompanionOptionValues; bgcolor: number }
}

function button({
	category,
	name,
	text,
	bgcolor = BLACK,
	action,
	feedback,
}: ButtonSpec): CompanionButtonPresetDefinition {
	return {
		type: 'button',
		category,
		name,
		style: { text, size: 'auto', color: WHITE, bgcolor },
		steps: [{ down: action ? [{ actionId: action.id, options: action.options }] : [], up: [] }],
		feedbacks: feedback
			? [{ feedbackId: feedback.id, options: feedback.options, style: { bgcolor: feedback.bgcolor, color: WHITE } }]
			: [],
	}
}

function channelButtons(model: Model, channel: number): ButtonSpec[] {
	const videoInput = CATALOGS[model].controls.find((control) => control.id === 'videoInput')
	const inputs = toChoices(videoInput?.kind === 'enum' ? videoInput.choices : {})
	return [
		{
			category: 'Channel Status',
			name: `Vid ${channel} Status`,
			text: `Vid ${channel}\\n$(aja-fs:vid${channel}_input)\\n$(aja-fs:vid${channel}_detected_format)`,
			feedback: { id: 'channelSignal', options: { channel }, bgcolor: GREEN },
		},
		{
			category: 'Freeze',
			name: `Freeze Vid ${channel}`,
			text: `FREEZE\\nVid ${channel}`,
			action: { id: 'freezeOutput', options: { channel, value: 'toggle' } },
			feedback: { id: 'channelFrozen', options: { channel }, bgcolor: BLUE },
		},
		{
			category: 'Test Pattern',
			name: `Test Pattern Vid ${channel}`,
			text: `BARS\\nVid ${channel}`,
			action: { id: 'testPattern', options: { channel, value: 'toggle' } },
			feedback: { id: 'testPattern', options: { channel }, bgcolor: RED },
		},
		...inputs.map(({ id, label }) => ({
			category: `Vid ${channel} Input`,
			name: `Vid ${channel} Input ${label}`,
			text: `Vid ${channel}\\n${label}`,
			action: { id: 'videoInput', options: { channel, value: id } },
			feedback: { id: 'videoInput', options: { channel, input: id }, bgcolor: GREEN },
		})),
	]
}

function buttons(model: Model): ButtonSpec[] {
	const { genlockSources, sdiInputCount } = CATALOGS[model]
	return [
		{
			category: 'Status',
			name: 'Connection',
			text: '$(aja-fs:system_name)\\n$(aja-fs:device_type)',
			bgcolor: RED,
			feedback: { id: 'connectionStatus', options: {}, bgcolor: GREEN },
		},
		{ category: 'Status', name: 'Reference', text: 'REF\\n$(aja-fs:genlock_source)\\n$(aja-fs:ref_format)' },
		...numberedChoices('SDI', sdiInputCount).map(({ id, label }) => ({
			category: 'SDI Inputs',
			name: label,
			text: `${label}\\n$(aja-fs:sdi${id}_format)`,
			feedback: { id: 'sdiInputDetected', options: { sdi: id }, bgcolor: GREEN },
		})),
		...numberedChoices('Recall Preset', PRESET_BUTTON_COUNT).map(({ id, label }) => ({
			category: 'Recall Presets',
			name: label,
			text: `RECALL\\n${id}`,
			action: { id: 'recallPreset', options: { preset: id } },
		})),
		...channelChoices(model).flatMap(({ id }) => channelButtons(model, Number(id))),
		...toChoices(genlockSources).map(({ id, label }) => ({
			category: 'Genlock',
			name: `Genlock ${label}`,
			text: `GENLOCK\\n${label}`,
			action: { id: 'genlockSource', options: { source: id } },
			feedback: { id: 'genlockSource', options: { source: id }, bgcolor: GREEN },
		})),
	]
}

export function presetDefinitions(model: Model): CompanionPresetDefinitions {
	return Object.fromEntries(buttons(model).map((spec) => [spec.name.toLowerCase().replace(/\W+/g, '_'), button(spec)]))
}
