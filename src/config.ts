import { Regex, type SomeCompanionConfigField } from '@companion-module/base'
import { isModel, type Model, MODELS } from './models.js'

const DEFAULT_PORT = 80

/** Connections created by older versions only have the host */
export interface ModuleConfig {
	host?: string
	port?: number
	model?: string
}

export interface DeviceConfig {
	host: string
	port: number
	model: Model | 'auto'
}

export function parseConfig(config: ModuleConfig): DeviceConfig | undefined {
	if (!config.host) return undefined
	return {
		host: config.host,
		port: config.port ?? DEFAULT_PORT,
		model: isModel(config.model) ? config.model : 'auto',
	}
}

export function GetConfigFields(): SomeCompanionConfigField[] {
	return [
		{ type: 'textinput', id: 'host', label: 'Target IP', width: 6, regex: Regex.IP },
		{ type: 'number', id: 'port', label: 'HTTP Port', width: 3, default: DEFAULT_PORT, min: 1, max: 65535 },
		{
			type: 'dropdown',
			id: 'model',
			label: 'Model',
			width: 3,
			default: 'auto',
			choices: [{ id: 'auto', label: 'Detect' }, ...MODELS.map((model) => ({ id: model, label: model }))],
			tooltip: 'Select the model to see its actions while the device is offline',
		},
	]
}
