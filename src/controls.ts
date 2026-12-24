import type { Model } from './models.js'
import * as t from './tables.js'
import type { EnumTable } from './tables.js'

/**
 * How the parameter ID is built:
 * - direct: the template is the ID
 * - inputBank: the device keeps one memory per video input, and the ID needs that input's suffix
 * - frameRateBank: the device keeps one memory per frame rate family
 */
type Storage = 'direct' | 'inputBank' | 'frameRateBank'

interface ControlBase {
	id: string
	name: string
	/** `{ch}` is replaced by the video channel and `{part}` by the selected part */
	param: string
	storage: Storage
	parts?: Readonly<Record<string, string>>
}

export interface EnumControl extends ControlBase {
	kind: 'enum'
	choices: EnumTable
	/** For choices that depend on the channel */
	isAvailable?: (channel: number, value: number) => boolean
}

export interface SwitchControl extends ControlBase {
	kind: 'switch'
	on: number
}

export interface NumberControl extends ControlBase {
	kind: 'number'
	/** Limits in raw units. Shown value = raw / scale */
	min: number
	max: number
	default: number
	scale: number
	step: number
}

export type Control = EnumControl | SwitchControl | NumberControl

type Extra = Partial<Pick<ControlBase, 'storage' | 'parts'>>
type NumberSpec = Pick<NumberControl, 'min' | 'max'> & Partial<Pick<NumberControl, 'default' | 'scale' | 'step'>>

const choice = (id: string, name: string, param: string, choices: EnumTable, extra: Extra = {}): EnumControl => ({
	kind: 'enum',
	id,
	name,
	param,
	choices,
	storage: 'direct',
	...extra,
})

const toggle = (id: string, name: string, param: string, extra: Extra & { on?: number } = {}): SwitchControl => ({
	kind: 'switch',
	id,
	name,
	param,
	on: 1,
	storage: 'direct',
	...extra,
})

const number = (id: string, name: string, param: string, spec: NumberSpec, extra: Extra = {}): NumberControl => ({
	kind: 'number',
	id,
	name,
	param,
	default: 0,
	scale: 1,
	step: 1,
	storage: 'direct',
	...spec,
	...extra,
})

const RGB = { Red: 'Red', Green: 'Green', Blue: 'Blue' }
const MASTER_RGB = { Master: 'Master', ...RGB }

const GAIN = { min: 0, max: 150, default: 100, scale: 100 }
const BLACK = { min: -200, max: 200, scale: 10, step: 5 }

const COMMON_CONTROLS: readonly Control[] = [
	toggle('freezeOutput', 'Freeze Output', 'eParamID_Vid{ch}FreezeOutput'),
	choice('lossOfInput', 'Loss of Input Action', 'eParamID_Vid{ch}FreezeOnInputLoss', t.LOSS_OF_INPUT_ACTIONS),
	toggle('testPattern', 'Test Pattern', 'eParamID_Vid{ch}VideoOutputMode', { on: 4 }),
	choice('upconvertMode', 'Up Convert Mode', 'eParamID_Vid{ch}UpconvertMode', t.UPCONVERT_MODES),
	choice('downconvertMode', 'Down Convert Mode', 'eParamID_Vid{ch}DownconvertMode', t.DOWNCONVERT_MODES),
	number('matteLuma', 'Matte Luma (%)', 'eParamID_Vid{ch}MatteLuma', { min: 0, max: 100 }),
	number('matteChroma', 'Matte Chroma (%)', 'eParamID_Vid{ch}MatteChroma', { min: 0, max: 100 }),
	number('matteHue', 'Matte Hue (degrees)', 'eParamID_Vid{ch}MatteHue', { min: 0, max: 359 }),
	toggle('procAmpEnable', 'ProcAmp Enable', 'eParamID_Vid{ch}YUVProcAmpEnable', { storage: 'inputBank' }),
	number('procAmpGain', 'ProcAmp Gain', 'eParamID_Vid{ch}YUVProcAmpGain', GAIN, { storage: 'inputBank' }),
	number('procAmpBlack', 'ProcAmp Black (IRE)', 'eParamID_Vid{ch}YUVProcAmpBlack', BLACK, { storage: 'inputBank' }),
	number(
		'procAmpHue',
		'ProcAmp Hue (degrees)',
		'eParamID_Vid{ch}YUVProcAmpHue',
		{ min: -179, max: 180 },
		{ storage: 'inputBank' },
	),
	number('procAmpSaturation', 'ProcAmp Saturation', 'eParamID_Vid{ch}YUVProcAmpSat', GAIN, { storage: 'inputBank' }),
	toggle('colorCorrectorEnable', 'Color Corrector Enable', 'eParamID_Vid{ch}RGBProcAmpEnable', {
		storage: 'inputBank',
	}),
	number('colorCorrectorGain', 'Color Corrector Gain', 'eParamID_Vid{ch}RGBProcAmpGain{part}', GAIN, {
		storage: 'inputBank',
		parts: RGB,
	}),
	number('colorCorrectorBlack', 'Color Corrector Black (IRE)', 'eParamID_Vid{ch}RGBProcAmpBlack{part}', BLACK, {
		storage: 'inputBank',
		parts: RGB,
	}),
	number(
		'colorCorrectorGamma',
		'Color Corrector Gamma',
		'eParamID_Vid{ch}RGBProcAmpGamma{part}',
		{ min: -100, max: 100, scale: 100 },
		{ storage: 'inputBank', parts: RGB },
	),
	choice('legalizer', 'Video Legalizer', 'eParamID_Vid{ch}VideoLegalizer', t.LEGALIZER_MODES),
	number('legalizerWhiteClip', 'Legalizer White Clip (%)', 'eParamID_Vid{ch}LegalizerWhiteClip', {
		min: 800,
		max: 1200,
		default: 1000,
		scale: 10,
		step: 5,
	}),
	number('legalizerBlackClip', 'Legalizer Black Clip (%)', 'eParamID_Vid{ch}LegalizerBlackClip', {
		min: -100,
		max: 200,
		scale: 10,
		step: 5,
	}),
	number('legalizerChromaClip', 'Legalizer Chroma Clip (%)', 'eParamID_Vid{ch}LegalizerChromaClip', {
		min: 600,
		max: 1400,
		default: 1000,
		scale: 10,
		step: 5,
	}),
]

const FS2_CONTROLS: readonly Control[] = [
	choice('videoInput', 'Video Input', 'eParamID_Vid{ch}VideoInput', t.FS2_VIDEO_INPUTS),
	choice(
		'outputFormat',
		'Output Format',
		'eParamID_Vid{ch}OutputFormat',
		{ ...t.FS2_OUTPUT_FORMATS_5994, ...t.FS2_OUTPUT_FORMATS_50, ...t.FS2_OUTPUT_FORMATS_60 },
		{ storage: 'frameRateBank' },
	),
	choice('testPatternType', 'Test Pattern Type', 'eParamID_Vid{ch}TestPatternVideo', t.FS2_TEST_PATTERNS),
	choice('backgroundFill', 'Background Fill', 'eParamID_Vid{ch}BackgroundFill', {
		...t.FS2_BACKGROUND_FILLS,
		1: 'Other video channel',
	}),
	...COMMON_CONTROLS,
]

/** Shared by the Live and Film pages, which keep separate memories. Values are raw: the display scale is unknown */
const hdrGrading = (prefix: string, label: string, param: string): readonly Control[] => [
	number(`${prefix}Saturation`, `${label} Saturation (raw)`, `${param}Saturation`, {
		min: 0,
		max: 2000,
		default: 1000,
	}),
	number(`${prefix}Exposure`, `${label} Exposure (raw)`, `${param}Exposure`, { min: -4000, max: 4000 }),
	number(`${prefix}ColorTemp`, `${label} Color Temperature (raw)`, `${param}ColorTemp`, { min: -10000, max: 10000 }),
	number(`${prefix}Tint`, `${label} Tint (raw)`, `${param}Tint`, { min: -16000, max: 16000 }),
]

const NEWER_FIRMWARE = '[unverified, newer firmware]'

const HDR_CONTROLS: readonly Control[] = [
	choice('hdrTransform', 'HDR Transform', 'eParamID_Vid{ch}ColorHDRTransform', {
		...t.HDR_TRANSFORMS,
		7: `NBCU LUT ${NEWER_FIRMWARE}`,
		8: `Colorfront Engine-TV ${NEWER_FIRMWARE}`,
	}),
	choice('colorfrontMode', 'Colorfront Engine Mode', 'eParamID_Vid{ch}ColorfrontMode', t.COLORFRONT_MODES),
	choice('dynamicRangeIn', 'Dynamic Range & Gamut IN', 'eParamID_Vid{ch}DynamicRangeAndGamut', t.DYNAMIC_RANGES_IN),
	choice(
		'dynamicRangeOut',
		'Dynamic Range & Gamut OUT',
		'eParamID_Vid{ch}DynamicRangeAndGamutOut',
		t.DYNAMIC_RANGES_OUT,
	),
	number(
		'hdrGain',
		'HDR Gain (raw)',
		'eParamID_Vid{ch}ColorHDRGain{part}',
		{ min: 0, max: 5000, default: 1000 },
		{ parts: MASTER_RGB },
	),
	number(
		'hdrLift',
		'HDR Lift (raw)',
		'eParamID_Vid{ch}ColorHDRLift{part}',
		{ min: -1000, max: 1000 },
		{ parts: MASTER_RGB },
	),
	number(
		'hdrGamma',
		'HDR Gamma (raw)',
		'eParamID_Vid{ch}ColorHDRGamma{part}',
		{ min: 0, max: 2000, default: 1000 },
		{ parts: MASTER_RGB },
	),
	...hdrGrading('hdr', 'HDR', 'eParamID_Vid{ch}ColorHDR'),
	number('hdrAmount', 'HDR Amount (raw)', 'eParamID_Vid{ch}ColorHDRAmount', { min: -1000, max: 1000 }),
	number('hdrSoftness', 'SDR Softness (raw)', 'eParamID_Vid{ch}ColorHDRSoftness', { min: 0, max: 1000 }),
	number('hdrLogLook', 'HDR Log Look (raw)', 'eParamID_Vid{ch}ColorHDRLogLook', { min: 0, max: 1000 }),
	number('hdrBT2408', 'BT.2408 Mode (raw)', 'eParamID_Vid{ch}ColorHDRBT2408', { min: 0, max: 1000 }),
	number('hdrPQNits', 'PQ Output Level (nits)', 'eParamID_Vid{ch}ColorHDRPQoutNitLvl', {
		min: 48,
		max: 4000,
		default: 1000,
	}),
	choice('filmColorfrontMode', 'Film Colorfront Mode', 'eParamID_Film_Vid{ch}ColorfrontMode', t.COLORFRONT_MODES),
	choice(
		'filmDynamicRangeIn',
		'Film Dynamic Range & Gamut IN',
		'eParamID_Film_Vid{ch}DynamicRangeAndGamut',
		t.FILM_DYNAMIC_RANGES_IN,
	),
	choice(
		'filmDynamicRangeOut',
		'Film Dynamic Range & Gamut OUT',
		'eParamID_Film_Vid{ch}DynamicRangeAndGamutOut',
		t.FILM_DYNAMIC_RANGES_OUT,
	),
	choice(
		'filmGradingColorspace',
		'Film Grading Colorspace',
		'eParamID_Film_Vid{ch}GradingColorspace',
		t.FILM_GRADING_COLORSPACES,
	),
	choice('filmLook', 'Film Look', 'eParamID_Film_Vid{ch}Look{part}Select', t.FILM_LOOKS, {
		parts: { A: 'Look A', B: 'Look B' },
	}),
	number('filmLookMix', 'Film Look A/B Mix (raw)', 'eParamID_Film_Vid{ch}LookABMix', {
		min: 0,
		max: 1000,
		default: 500,
	}),
	...hdrGrading('film', 'Film', 'eParamID_Film_Vid{ch}ColorHDR'),
	choice('lutBBC', 'BBC HLG LUT', 'eParamID_Vid{ch}ColorHDRLUTBBC', t.BBC_LUTS),
	choice('lutUser', 'User LUT', 'eParamID_Vid{ch}ColorHDRLUTUser', t.USER_LUTS),
	choice('lutColorspace', 'LUT Colorspace', 'eParamID_Vid{ch}LUTDyn_{part}Colorspace', t.LUT_COLORSPACES, {
		parts: { In: 'Input', Out: 'Output' },
	}),
	choice('lutRange', 'LUT Range', 'eParamID_Vid{ch}LUTDyn_{part}Scale', t.LUT_RANGES, {
		parts: { In: 'Input', Out: 'Output' },
	}),
	choice(
		'lutTransferCharacteristic',
		'LUT Transfer Characteristic',
		'eParamID_Vid{ch}LUTDyn_TransferChar',
		t.LUT_TRANSFER_CHARACTERISTICS,
	),
	toggle('sdrPreview', `SDR Preview ${NEWER_FIRMWARE}`, 'eParamID_Vid{ch}SdrPreview'),
]

const FS4_CONTROLS: readonly Control[] = [
	choice('videoInput', 'Video Input', 'eParamID_Vid{ch}VideoInput', t.FS4_VIDEO_INPUTS),
	choice(
		'outputFormat',
		'Output Format',
		'eParamID_Vid{ch}OutputFormat',
		{ ...t.FS4_OUTPUT_FORMATS_5994, ...t.FS4_OUTPUT_FORMATS_50, ...t.FS4_OUTPUT_FORMATS_60 },
		{ storage: 'frameRateBank' },
	),
	choice('testPatternType', 'Test Pattern Type', 'eParamID_Vid{ch}TestPatternVideo', t.FS4_TEST_PATTERNS),
	{
		...choice('backgroundFill', 'Background Fill', 'eParamID_Vid{ch}BackgroundFill', {
			...t.FS4_BACKGROUND_FILLS,
			2: 'Vid 1',
		}),
		// Values 2 to 5 are Vid 1 to 4, and a channel cannot be its own background
		isAvailable: (channel, value) => value !== channel + 1,
	},
	...COMMON_CONTROLS,
	...HDR_CONTROLS,
]

interface ModelCatalog {
	controls: readonly Control[]
	genlockSources: EnumTable
	frameRates: EnumTable
	formats: EnumTable
	/** Detected-format raw values that mean there is no signal */
	noSignalFormats: readonly number[]
	/** Parameter ID suffixes, indexed by the raw value of the VideoInput parameter */
	inputBankSuffixes: readonly string[]
	/** Output formats accepted by each FrameRateMode raw value */
	frameRateBanks: ReadonlyArray<{ suffix: string; formats: EnumTable }>
	sdiInputCount: number
	hasAudioRouting: boolean
	hasHdr: boolean
}

const FS2_CATALOG: ModelCatalog = {
	controls: FS2_CONTROLS,
	genlockSources: t.FS2_GENLOCK_SOURCES,
	frameRates: t.FS2_FRAME_RATES,
	formats: t.FS2_DETECTED_FORMATS,
	noSignalFormats: [56],
	inputBankSuffixes: [
		'_SDI1',
		'_SDI2',
		'_SDIDualLink',
		'_Fiber1',
		'_Fiber2',
		'_FiberDualLink',
		'_HDMI',
		'_Composite',
		'_Component',
	],
	frameRateBanks: [
		{ suffix: '_5923', formats: t.FS2_OUTPUT_FORMATS_5994 },
		{ suffix: '_5025', formats: t.FS2_OUTPUT_FORMATS_50 },
		{ suffix: '_6024', formats: t.FS2_OUTPUT_FORMATS_60 },
	],
	sdiInputCount: 0,
	hasAudioRouting: false,
	hasHdr: false,
}

const FS4_CATALOG: ModelCatalog = {
	controls: FS4_CONTROLS,
	genlockSources: t.FS4_GENLOCK_SOURCES,
	frameRates: t.FS4_FRAME_RATES,
	formats: { ...t.FS4_DETECTED_FORMATS, 103: 'No SFP' },
	noSignalFormats: [98, 103],
	inputBankSuffixes: [
		'SDI1',
		'SDI2',
		'SDI3',
		'SDI4',
		'SDI1_2_DualLink',
		'SDI3_4_DualLink',
		'SDI5',
		'SDI6',
		'SDI7',
		'SDI8',
		'SDI5_6_DualLink',
		'SDI7_8_DualLink',
	],
	frameRateBanks: [
		{ suffix: '_5923', formats: t.FS4_OUTPUT_FORMATS_5994 },
		{ suffix: '_5025', formats: t.FS4_OUTPUT_FORMATS_50 },
		{ suffix: '_6024', formats: t.FS4_OUTPUT_FORMATS_60 },
	],
	sdiInputCount: 8,
	hasAudioRouting: true,
	hasHdr: true,
}

export const CATALOGS: Readonly<Record<Model, ModelCatalog>> = {
	FS2: FS2_CATALOG,
	FS4: FS4_CATALOG,
	'FS-HDR': FS4_CATALOG,
}
