import type { CompanionVariableDefinition, CompanionVariableValues } from '@companion-module/base'
import { FRAME_RATE_PARAM, MODE_PARAM, videoInputParam } from './commands.js'
import { CATALOGS } from './controls.js'
import { channelCount, type Model } from './models.js'
import type { TrackedParam } from './session.js'
import { DYNAMIC_RANGES_IN, DYNAMIC_RANGES_OUT, type EnumTable, HDR_TRANSFORMS } from './tables.js'

export interface StatusVariable {
	variableId: string
	name: string
	param: string
	/** Missing for free text parameters */
	labels?: EnumTable
}

const DEVICE_VARIABLES: readonly CompanionVariableDefinition[] = [
	{ variableId: 'device_type', name: 'Device Type' },
	{ variableId: 'product_id', name: 'Product ID' },
]

function channelVariables(model: Model, ch: number): StatusVariable[] {
	const { controls, formats, hasHdr } = CATALOGS[model]
	const videoInput = controls.find((control) => control.id === 'videoInput')
	const status = (suffix: string, name: string, param: string, labels: EnumTable): StatusVariable => ({
		variableId: `vid${ch}_${suffix}`,
		name: `Vid ${ch} ${name}`,
		param,
		labels,
	})

	const common = [
		status('input', 'Input', videoInputParam(ch), videoInput?.kind === 'enum' ? videoInput.choices : {}),
		status('detected_format', 'Detected Format', `eParamID_Vid${ch}DetectedInputFormat`, formats),
		status('output_format', 'Output Format', `eParamID_Vid${ch}ActualOutputFormat`, formats),
		status('freeze', 'Freeze', `eParamID_Vid${ch}FreezeOutput`, { 0: 'Off', 1: 'On' }),
		status('test_pattern', 'Test Pattern', `eParamID_Vid${ch}VideoOutputMode`, { 0: 'Off', 4: 'On' }),
	]
	if (!hasHdr) return common
	return [
		...common,
		status('hdr_transform', 'HDR Transform', `eParamID_Vid${ch}ColorHDRTransform`, HDR_TRANSFORMS),
		status('dyn_range_in', 'Dynamic Range IN', `eParamID_Vid${ch}DynamicRangeAndGamut`, DYNAMIC_RANGES_IN),
		status('dyn_range_out', 'Dynamic Range OUT', `eParamID_Vid${ch}DynamicRangeAndGamutOut`, DYNAMIC_RANGES_OUT),
	]
}

const range = (count: number): number[] => Array.from({ length: count }, (_, index) => index + 1)

/** The single list of what the module follows on the device: variables and feedbacks are based on it */
export function statusVariables(model: Model): StatusVariable[] {
	const { formats, frameRates, genlockSources, hasHdr, sdiInputCount } = CATALOGS[model]
	return [
		{ variableId: 'system_name', name: 'System Name', param: 'eParamID_SystemName' },
		{ variableId: 'software_version', name: 'Software Version', param: 'eParamID_SoftwareVersion' },
		{ variableId: 'ref_format', name: 'Reference Format', param: 'eParamID_DetectedReferenceFormat', labels: formats },
		{ variableId: 'genlock_source', name: 'Genlock Source', param: 'eParamID_GenlockSource', labels: genlockSources },
		{ variableId: 'frame_rate_mode', name: 'Frame Rate Mode', param: FRAME_RATE_PARAM, labels: frameRates },
		...(hasHdr
			? [
					{
						variableId: 'operating_mode',
						name: 'Operating Mode',
						param: MODE_PARAM,
						labels: { 1: 'HD/SD Four Channel', 2: '4K/UHD' },
					},
				]
			: []),
		...range(sdiInputCount).map((sdi) => ({
			variableId: `sdi${sdi}_format`,
			name: `SDI ${sdi} Input Format`,
			param: `eParamID_SDI${sdi}DetectedInputFormat`,
			labels: formats,
		})),
		...range(channelCount(model)).flatMap((ch) => channelVariables(model, ch)),
	]
}

export function trackedParams(model: Model): TrackedParam[] {
	return statusVariables(model).map(({ param, labels }) => ({ id: param, isText: labels === undefined }))
}

export function variableDefinitions(model: Model | undefined): CompanionVariableDefinition[] {
	const status = model ? statusVariables(model).map(({ variableId, name }) => ({ variableId, name })) : []
	return [...DEVICE_VARIABLES, ...status]
}

/** Unknown parameters become undefined, so stale values never stay on the buttons */
export function variableValues(model: Model, state: ReadonlyMap<string, string>): CompanionVariableValues {
	return Object.fromEntries(
		statusVariables(model).map(({ variableId, param, labels }) => {
			const raw = state.get(param)
			return [variableId, raw === undefined ? undefined : (labels?.[Number(raw)] ?? raw)]
		}),
	)
}
