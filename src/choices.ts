import type { DropdownChoice } from '@companion-module/base'
import { channelCount, type Model } from './models.js'
import type { EnumTable } from './tables.js'

export function toChoices(table: EnumTable): DropdownChoice[] {
	return Object.entries(table).map(([raw, label]) => ({ id: Number(raw), label }))
}

export function numberedChoices(label: string, count: number): DropdownChoice[] {
	return Array.from({ length: count }, (_, index) => ({ id: index + 1, label: `${label} ${index + 1}` }))
}

export function channelChoices(model: Model): DropdownChoice[] {
	return numberedChoices('Video', channelCount(model))
}

export function firstId(choices: readonly DropdownChoice[]): DropdownChoice['id'] {
	return choices[0]?.id ?? ''
}
