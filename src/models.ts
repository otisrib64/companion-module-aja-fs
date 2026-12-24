export const MODELS = ['FS2', 'FS4', 'FS-HDR'] as const
export type Model = (typeof MODELS)[number]

export function isModel(value: unknown): value is Model {
	return MODELS.some((model) => model === value)
}

export function channelCount(model: Model): number {
	return model === 'FS2' ? 2 : 4
}

/** The FS4 and FS-HDR report their internal codenames as product ID */
const PRODUCT_ID_PATTERNS: ReadonlyArray<readonly [RegExp, Model]> = [
	[/TORU|FS-?HDR/i, 'FS-HDR'],
	[/SATO|FS4/i, 'FS4'],
	[/FS2/i, 'FS2'],
]

export function detectModel(productId: string): Model | undefined {
	return PRODUCT_ID_PATTERNS.find(([pattern]) => pattern.test(productId))?.[1]
}

export class ModelError extends Error {}

/** Every model gives a different meaning to the same raw values, so a wrong guess would control the wrong thing */
export function resolveModel(configured: Model | 'auto', productId: string): Model {
	const detected = detectModel(productId)
	if (configured === 'auto') {
		if (!detected) throw new ModelError(`Unknown product "${productId}", select the model manually`)
		return detected
	}
	if (detected && detected !== configured) {
		throw new ModelError(`Configured as ${configured}, but the device is a ${detected}`)
	}
	return configured
}
