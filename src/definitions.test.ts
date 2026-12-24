import { describe, expect, it, vi } from 'vitest'
import type { CompanionOptionValues } from '@companion-module/base'
import { actionDefinitions } from './actions.js'
import { feedbackDefinitions } from './feedbacks.js'
import { MODELS } from './models.js'
import { presetDefinitions } from './presets.js'
import { trackedParams, variableDefinitions, variableValues } from './variables.js'

interface Field {
	id: string
	choices?: ReadonlyArray<{ id: string | number }>
}

function assertOptionsMatch(fields: readonly Field[], options: CompanionOptionValues): void {
	expect(Object.keys(options).sort()).toEqual(fields.map(({ id }) => id).sort())
	for (const { id, choices } of fields) {
		if (choices) expect(choices.map((choice) => choice.id)).toContain(options[id])
	}
}

function fieldsOf(definition: { options: readonly object[] } | false | undefined): Field[] {
	if (!definition) throw new Error('definition not found')
	return definition.options.map((option) => option as Field)
}

describe.each(MODELS)('%s definitions', (model) => {
	const actions = actionDefinitions(model, vi.fn())
	const feedbacks = feedbackDefinitions(model, { isOnline: () => true, read: () => undefined })
	const presets = Object.values(presetDefinitions(model)).flatMap((preset) =>
		preset?.type === 'button' ? [preset] : [],
	)

	it('has presets that only use existing actions, options and values', () => {
		for (const action of presets.flatMap(({ steps }) => steps.flatMap(({ down }) => down))) {
			assertOptionsMatch(fieldsOf(actions[action.actionId]), action.options)
		}
	})

	it('has presets that only use existing feedbacks, options and values', () => {
		for (const feedback of presets.flatMap((preset) => preset.feedbacks)) {
			assertOptionsMatch(fieldsOf(feedbacks[feedback.feedbackId]), feedback.options)
		}
	})

	it('has presets that only use existing variables', () => {
		const known = variableDefinitions(model).map(({ variableId }) => variableId)
		const used = presets.flatMap(({ style }) => [...style.text.matchAll(/\$\(aja-fs:(\w+)\)/g)].map(([, id]) => id))
		expect(used.filter((id) => !known.includes(id))).toEqual([])
	})

	it('follows every parameter only once', () => {
		const ids = trackedParams(model).map(({ id }) => id)
		expect(new Set(ids).size).toBe(ids.length)
	})
})

describe('variableValues', () => {
	it.each([
		{ model: 'FS2', raw: '4', label: 'Fiber2' },
		{ model: 'FS4', raw: '4', label: '1/2 DualLink' },
	] as const)('shows input $raw of the $model as $label', ({ model, raw, label }) => {
		expect(variableValues(model, new Map([['eParamID_Vid1VideoInput', raw]])).vid1_input).toBe(label)
	})

	it('clears values that are not known', () => {
		expect(variableValues('FS2', new Map()).vid1_input).toBeUndefined()
	})
})

describe('actions kept from v0.1', () => {
	it('keeps the IDs and options that existing buttons use', () => {
		const actions = actionDefinitions('FS4', vi.fn())
		assertOptionsMatch(fieldsOf(actions.set_audio_output), { mode: 18, output: 1 })
		assertOptionsMatch(fieldsOf(actions.set_audio_embed_map), { sourceChannel: 282, output: 4, outputChannel: 16 })
	})
})
