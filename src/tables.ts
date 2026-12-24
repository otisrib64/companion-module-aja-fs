/**
 * Raw value -> label tables, generated from the parameter descriptors published by the devices themselves
 * (FS2 and FS-HDR dumps attached to https://github.com/bitfocus/companion-module-aja-fs/issues/1).
 *
 * The same raw value often means different things on the FS2 and on the FS4 / FS-HDR: never share a table
 * between models without checking both descriptors.
 */
export type EnumTable = Readonly<Record<number, string>>

export const OFF_ON: EnumTable = {
	0: 'Off',
	1: 'On',
}

export const FS2_VIDEO_INPUTS: EnumTable = {
	0: 'SDI1',
	1: 'SDI2',
	2: 'SDI DualLink',
	3: 'Fiber1',
	4: 'Fiber2',
	5: 'Fiber Dual',
	6: 'HDMI',
	7: 'Composite',
	8: 'Component',
}

export const FS2_GENLOCK_SOURCES: EnumTable = {
	0: 'Reference',
	1: 'Vid1 Input',
	2: 'Vid2 Input',
	3: 'Free Run',
}

export const FS2_FRAME_RATES: EnumTable = {
	0: '59.94 / 23.98',
	1: '50 / 25',
	2: '60 / 24',
}

export const FS2_DETECTED_FORMATS: EnumTable = {
	2: '525PsF29.97',
	3: '525i59.94',
	6: '625PsF25',
	7: '625i50',
	11: '720p23.98',
	12: '720p24',
	13: '720p25',
	14: '720p29.97',
	15: '720p30',
	16: '720p50',
	17: '720p59.94',
	18: '720p60',
	19: '1080i50',
	20: '1080i59.94',
	21: '1080i60',
	22: '1080PsF23.98',
	23: '1080PsF24',
	24: '1080PsF25',
	25: '1080PsF29.97',
	26: '1080PsF30',
	27: '1080p23.98',
	28: '1080p24',
	29: '1080p25',
	30: '1080p29.97',
	31: '1080p30',
	32: '1080p50',
	33: '1080p59.94',
	34: '1080p60',
	43: '2K1080p23.98',
	44: '2K1080p24',
	45: '2K1080p25',
	46: '2K1080p29.97',
	47: '2K1080p30',
	48: '2K1080p50',
	49: '2K1080p59.94',
	50: '2K1080p60',
	56: 'No Input',
}

export const FS2_OUTPUT_FORMATS_5994: EnumTable = {
	3: '525i59.94',
	17: '720p59.94',
	20: '1080i59.94',
	22: '1080PsF23.98',
	25: '1080PsF29.97',
	27: '1080p23.98',
	30: '1080p29.97',
	33: '1080p59.94',
	43: '2K1080p23.98',
	46: '2K1080p29.97',
	49: '2K1080p59.94',
	58: 'Follow INPUT',
	59: 'Follow REF',
}

export const FS2_OUTPUT_FORMATS_50: EnumTable = {
	7: '625i50',
	16: '720p50',
	19: '1080i50',
	24: '1080PsF25',
	29: '1080p25',
	32: '1080p50',
	45: '2K1080p25',
	48: '2K1080p50',
	58: 'Follow INPUT',
	59: 'Follow REF',
}

export const FS2_OUTPUT_FORMATS_60: EnumTable = {
	18: '720p60',
	21: '1080i60',
	23: '1080PsF24',
	26: '1080PsF30',
	28: '1080p24',
	31: '1080p30',
	34: '1080p60',
	44: '2K1080p24',
	47: '2K1080p30',
	50: '2K1080p60',
	58: 'Follow INPUT',
	59: 'Follow REF',
}

export const FS2_TEST_PATTERNS: EnumTable = {
	0: '100% Bars',
	1: '75% Bars',
	2: 'Ramp',
	3: 'Multiburst',
	6: 'Flat Field',
	8: 'Black',
}

export const FS2_BACKGROUND_FILLS: EnumTable = {
	0: 'Black',
	1: 'Video2',
	3: 'Matte',
}

export const FS4_VIDEO_INPUTS: EnumTable = {
	0: 'SDI1',
	1: 'SDI2',
	2: 'SDI3',
	3: 'SDI4',
	4: '1/2 DualLink',
	5: '3/4 DualLink',
	6: 'SDI5',
	7: 'SDI6',
	8: 'SDI7',
	9: 'SDI8',
	10: '5/6 DualLink',
	11: '7/8 DualLink',
}

export const FS4_GENLOCK_SOURCES: EnumTable = {
	0: 'Reference',
	1: 'Free Run',
	2: 'SDI1',
	3: 'SDI2',
	4: 'SDI3',
	5: 'SDI4',
	6: 'SDI5',
	7: 'SDI6',
	8: 'SDI7',
	9: 'SDI8',
}

export const FS4_FRAME_RATES: EnumTable = {
	0: '59/29/23',
	1: '50/25',
	2: '60/30/24',
}

export const FS4_DETECTED_FORMATS: EnumTable = {
	2: '525PsF2997',
	3: '525i5994',
	6: '625PsF25',
	7: '625i50',
	11: '720p2398',
	12: '720p24',
	13: '720p25',
	14: '720p2997',
	15: '720p30',
	16: '720p50',
	17: '720p5994',
	18: '720p60',
	19: '1080i50',
	20: '1080i5994',
	21: '1080i60',
	22: '1080PsF2398',
	23: '1080PsF24',
	24: '1080PsF25',
	25: '1080PsF2997',
	26: '1080PsF30',
	27: '1080p2398',
	28: '1080p24',
	29: '1080p25',
	30: '1080p2997',
	31: '1080p30',
	32: '1080p50',
	33: '1080p5994',
	34: '1080p60',
	38: '2KPsF2398',
	39: '2KPsF24',
	40: '2KPsF25',
	41: '2KPsF2997',
	42: '2KPsF30',
	43: '2Kp2398',
	44: '2Kp24',
	45: '2Kp25',
	46: '2Kp2997',
	47: '2Kp30',
	48: '2Kp50',
	49: '2Kp5994',
	50: '2Kp60',
	56: 'UHD2160p2398',
	57: 'UHD2160p24',
	58: 'UHD2160p25',
	59: 'UHD2160p2997',
	60: 'UHD2160p30',
	61: 'UHD2160p50',
	62: 'UHD2160p5994',
	63: 'UHD2160p60',
	64: '4K2160p2398',
	65: '4K2160p24',
	66: '4K2160p25',
	67: '4K2160p2997',
	68: '4K2160p30',
	69: '4K2160p50',
	70: '4K2160p5994',
	71: '4K2160p60',
	72: 'UHD2160p2398',
	73: 'UHD2160p24',
	74: 'UHD2160p25',
	75: 'UHD2160p2997',
	76: 'UHD2160p30',
	77: 'UHD2160p50',
	78: 'UHD2160p5994',
	79: 'UHD2160p60',
	80: '4K2160p2398',
	81: '4K2160p24',
	82: '4K2160p25',
	83: '4K2160p2997',
	84: '4K2160p30',
	85: '4K2160p50',
	86: '4K2160p5994',
	87: '4K2160p60',
	88: 'UHD2160PsF2398',
	89: 'UHD2160PsF24',
	90: 'UHD2160PsF25',
	91: 'UHD2160PsF2997',
	92: 'UHD2160PsF30',
	93: '4K2160PsF2398',
	94: '4K2160PsF24',
	95: '4K2160PsF25',
	96: '4K2160PsF2997',
	97: '4K2160PsF30',
	98: 'No Input',
}

export const FS4_OUTPUT_FORMATS_5994: EnumTable = {
	3: '525i5994',
	17: '720p5994',
	20: '1080i5994',
	22: '1080PsF2398',
	25: '1080PsF2997',
	27: '1080p2398',
	30: '1080p2997',
	33: '1080p5994',
	43: '2Kp2398',
	46: '2Kp2997',
	49: '2Kp5994',
	100: 'Follow INPUT',
	101: 'Follow REF',
}

export const FS4_OUTPUT_FORMATS_50: EnumTable = {
	7: '625i50',
	16: '720p50',
	19: '1080i50',
	24: '1080PsF25',
	29: '1080p25',
	32: '1080p50',
	45: '2Kp25',
	48: '2Kp50',
	100: 'Follow INPUT',
	101: 'Follow REF',
}

export const FS4_OUTPUT_FORMATS_60: EnumTable = {
	18: '720p60',
	21: '1080i60',
	23: '1080PsF24',
	26: '1080PsF30',
	28: '1080p24',
	31: '1080p30',
	34: '1080p60',
	44: '2Kp24',
	47: '2Kp30',
	50: '2Kp60',
	100: 'Follow INPUT',
	101: 'Follow REF',
}

export const FS4_TEST_PATTERNS: EnumTable = {
	0: 'SDR Bars 100%',
	1: 'SDR Bars 75%',
	6: 'Flat Field',
	8: 'Black',
	13: 'HDR Bars HLG Narrow Range',
	14: 'HDR Bars PQ Narrow Range',
	15: 'HDR Bars PQ Full Range',
}

export const FS4_BACKGROUND_FILLS: EnumTable = {
	0: 'Black',
	1: 'Matte',
	3: 'Vid 2',
	4: 'Vid 3',
	5: 'Vid 4',
}

export const UPCONVERT_MODES: EnumTable = {
	0: '4x3 Pillar',
	1: '14x9 Pillar',
	2: 'Full Screen',
	3: 'LB to Full',
	4: 'Wide Zoom',
}

export const DOWNCONVERT_MODES: EnumTable = {
	0: 'Crop',
	1: 'Anamorphic',
	2: '14x9',
	3: 'Auto AFD',
	4: 'Letterbox',
}

export const LOSS_OF_INPUT_ACTIONS: EnumTable = {
	0: 'Black',
	1: 'Freeze',
}

export const LEGALIZER_MODES: EnumTable = {
	0: 'Off',
	1: 'YUV',
	2: 'RGB',
}

export const HDR_TRANSFORMS: EnumTable = {
	0: 'Colorfront Engine-Live',
	1: 'BBC HLG LUT',
	2: 'User LUT',
	3: 'Dynamic LUT',
	4: 'Off',
	5: 'Colorfront Engine-Film',
}

export const COLORFRONT_MODES: EnumTable = {
	0: 'Default',
	1: 'Adjust',
}

export const DYNAMIC_RANGES_IN: EnumTable = {
	0: 'SDR BT.709 100 Nits',
	1: 'PQ BT.2020 1000 Nits',
	2: 'PQ P3D65 1000 Nits',
	3: 'Hybrid Log Gamma BT.2100',
	4: 'Sony SLog3 S-Gamut3',
	5: 'ARRI Log C Wide Gamut',
	6: 'Panasonic V-Log',
	7: 'Red Log3G10 Wide Gamut',
	8: 'Canon Log 2',
	9: 'Canon Log 3',
	10: 'Sony SLog3 S-Gamut3 Cine',
	11: 'Sony SLog3 BT.2020',
	12: 'HLG Extended BT.2100',
	13: 'Hybrid Log Gamma BT.709',
	15: 'SDR Extended BT.709',
}

export const DYNAMIC_RANGES_OUT: EnumTable = {
	0: 'SDR BT.709 100 Nits',
	1: 'PQ BT.2020 1000 Nits',
	2: 'Hybrid Log Gamma BT.2100',
	3: 'Sony SLog3 S-Gamut3',
	4: 'Sony SLog3 BT.2020',
	5: 'ARRI Log C Wide Gamut',
	6: 'HLG Extended BT.2100',
	7: 'Hybrid Log Gamma BT.709',
	9: 'SDR Extended BT.709',
}

export const FILM_DYNAMIC_RANGES_IN: EnumTable = {
	0: 'SDR BT.709 100 Nits',
	1: 'PQ BT.2020 1000 Nits',
	2: 'PQ P3D65 1000 Nits',
	3: 'Hybrid Log Gamma BT.2100',
	4: 'Sony SLog3 S-Gamut3',
	5: 'ARRI Log C Wide Gamut',
	6: 'Panasonic V-Log',
	7: 'Red Log3G10 Wide Gamut',
	8: 'Canon Log 2',
	9: 'Canon Log 3',
	10: 'Sony SLog3 S-Gamut3 Cine',
	11: 'Sony SLog3 BT.2020',
	12: 'HLG Extended BT.2100',
	13: 'Hybrid Log Gamma BT.709',
	14: 'ACEScct',
	15: 'SDR Extended BT.709',
}

export const FILM_DYNAMIC_RANGES_OUT: EnumTable = {
	0: 'SDR BT.709 100 Nits',
	1: 'PQ BT.2020 1000 Nits',
	2: 'Hybrid Log Gamma BT.2100',
	3: 'Sony SLog3 S-Gamut3',
	4: 'Sony SLog3 BT.2020',
	5: 'ARRI Log C Wide Gamut',
	6: 'HLG Extended BT.2100',
	7: 'Hybrid Log Gamma BT.709',
	8: 'ACEScct',
	9: 'SDR Extended BT.709',
}

export const FILM_GRADING_COLORSPACES: EnumTable = {
	0: 'LogC',
	1: 'ACEScct',
	2: 'SLog3',
}

export const FILM_LOOKS: EnumTable = {
	0: 'MasterLook',
	1: 'MasterBroadcast',
	2: 'MasterLookBright',
	3: 'MasterLookCool',
	4: 'MasterLookLowCon',
	5: 'MasterLookSoftColor',
	6: 'MasterLookVivid',
	7: 'MasterLookWarm',
	8: 'MasterPastelD60',
	9: 'MasterPastelD65',
	10: 'Agfa',
	11: 'ARRI K1S1',
	12: 'Bleach',
	13: 'ClassicFilm',
	14: 'Ektachrome',
	15: 'FilmBlended',
	16: 'FilmBlendedLoCon',
	17: 'FujiDI',
	18: 'FujiXD',
	19: 'GenericFilm',
	20: 'Kodachrome',
	21: 'ReversalClassic',
}

export const BBC_LUTS: EnumTable = {
	0: 'Unity',
	1: 'SDR SR > HLG v1.3',
	2: 'SDR SR UC > HLG v1.3',
	3: 'SDR DR > HLG v1.3',
	4: 'SDR DR UC > HLG v1.3',
	5: 'PQ 1000 Nits > HLG v1.3',
	6: 'PQ 4000 Nits > HLG v1.3',
	7: 'SLog3 100% > HLG v1.3',
	8: 'SLog3 200% > HLG v1.3',
	9: 'HLG > SDR SR v1.3',
	10: 'HLG > SDR DR v1.3',
	11: 'HLG > PQ 1000 Nits v1.3',
	12: 'SDR SR > HLG Strict v1.3',
	13: 'SDR SR UC > HLG Strict v1.3',
	14: 'HLG > SDR SR Strict v1.3',
	17: 'HLG > SDR DR v1.2',
}

export const USER_LUTS: EnumTable = {
	0: 'Unity',
	1: '(1)',
	2: '(2)',
	3: '(3)',
	4: '(4)',
	5: '(5)',
	6: '(6)',
	7: '(7)',
	8: '(8)',
	9: '(9)',
	10: '(10)',
}

export const LUT_COLORSPACES: EnumTable = {
	0: 'BT.709',
	1: 'BT.2020',
}

export const LUT_RANGES: EnumTable = {
	0: 'SMPTE',
	1: 'Full',
}

export const LUT_TRANSFER_CHARACTERISTICS: EnumTable = {
	0: 'SDR',
	1: 'HLG',
	2: 'PQ',
}

export const AUDIO_OUTPUT_SOURCES: EnumTable = {
	0: 'SDI1 Input',
	1: 'SDI2 Input',
	2: 'SDI3 Input',
	3: 'SDI4 Input',
	4: 'SDI5 Input',
	5: 'SDI6 Input',
	6: 'SDI7 Input',
	7: 'SDI8 Input',
	8: 'AES/EBU In',
	9: 'MADI BNC In',
	10: 'MADI Fiber In',
	11: 'Mix Down 1 L|R',
	12: 'Mix Down 2 L|R',
	15: 'Sig Gen 1KHz',
	16: 'Sig Gen 400Hz',
	17: 'Mute',
	18: 'Map',
}
