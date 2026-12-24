import { describe, expect, it } from 'vitest'
import { resolveModel } from './models.js'

describe('resolveModel', () => {
	it.each([
		['FS2', 'FS2'],
		['SATO', 'FS4'],
		['TORU', 'FS-HDR'],
	] as const)('detects product %s as %s', (productId, model) => {
		expect(resolveModel('auto', productId)).toBe(model)
	})

	it('trusts the selected model for an unknown product', () => {
		expect(resolveModel('FS4', 'NEW')).toBe('FS4')
	})

	it('rejects an unknown product without a selected model', () => {
		expect(() => resolveModel('auto', 'NEW')).toThrow('select the model manually')
	})

	it('rejects a device that is not the selected model', () => {
		expect(() => resolveModel('FS4', 'FS2')).toThrow('the device is a FS2')
	})
})
