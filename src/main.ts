import { InstanceBase, InstanceStatus, runEntrypoint, type SomeCompanionConfigField } from '@companion-module/base'
import { actionDefinitions, type RunCommand } from './actions.js'
import { DeviceCommands } from './commands.js'
import { type DeviceConfig, GetConfigFields, type ModuleConfig, parseConfig } from './config.js'
import { feedbackDefinitions } from './feedbacks.js'
import { AjaHttp } from './http.js'
import { type Model, ModelError, resolveModel } from './models.js'
import { presetDefinitions } from './presets.js'
import { runSession, type TrackedParam } from './session.js'
import { UpgradeScripts } from './upgrades.js'
import { trackedParams, variableDefinitions, variableValues } from './variables.js'

export class ModuleInstance extends InstanceBase<ModuleConfig> {
	#session: AbortController | undefined
	#model: Model | undefined
	/** Only set while online, so commands are never sent to a device we lost */
	#device: DeviceCommands | undefined
	#state = new Map<string, string>()

	async init(config: ModuleConfig): Promise<void> {
		this.#start(config)
	}

	async configUpdated(config: ModuleConfig): Promise<void> {
		this.#stop()
		this.#start(config)
	}

	async destroy(): Promise<void> {
		this.#stop()
	}

	getConfigFields(): SomeCompanionConfigField[] {
		return GetConfigFields()
	}

	#start(rawConfig: ModuleConfig): void {
		const config = parseConfig(rawConfig)
		this.#defineFor(config && config.model !== 'auto' ? config.model : undefined)
		if (!config) {
			this.updateStatus(InstanceStatus.BadConfig, 'Missing target')
			return
		}
		this.updateStatus(InstanceStatus.Connecting)
		this.#follow(config)
	}

	#stop(): void {
		this.#session?.abort()
		this.#clearState()
	}

	#follow(config: DeviceConfig): void {
		const session = new AbortController()
		this.#session = session
		const http = new AjaHttp(config.host, config.port)

		runSession(
			http,
			{
				onIdentified: (productId) => this.#identify(config, productId),
				onOnline: (values) => this.#goOnline(http, values),
				onChanged: (values) => this.#applyChanges(values),
				onOffline: (error) => this.#goOffline(error),
			},
			session.signal,
		).catch((error: unknown) => {
			this.log('error', `Session stopped: ${String(error)}`)
			this.updateStatus(InstanceStatus.UnknownError, String(error))
		})
	}

	#identify(config: DeviceConfig, productId: string): readonly TrackedParam[] {
		const model = resolveModel(config.model, productId)
		if (model !== this.#model) this.#defineFor(model)
		this.setVariableValues({ device_type: model, product_id: productId })
		return trackedParams(model)
	}

	#goOnline(http: AjaHttp, values: ReadonlyMap<string, string>): void {
		if (!this.#model) return
		const device = new DeviceCommands(http, this.#model, (id, raw) => {
			// The device may have been lost or replaced while it was answering
			if (this.#device === device) this.#applyChanges(new Map([[id, raw]]))
		})
		this.#device = device
		this.updateStatus(InstanceStatus.Ok)
		this.log('info', `Connected to ${this.#model}`)
		this.#applyChanges(values)
	}

	#goOffline(error: Error): void {
		const wasOnline = this.#device !== undefined
		this.#clearState()
		const status = error instanceof ModelError ? InstanceStatus.BadConfig : InstanceStatus.ConnectionFailure
		this.updateStatus(status, error.message)
		this.log(wasOnline ? 'warn' : 'debug', `Not connected: ${error.message}`)
	}

	#applyChanges(values: ReadonlyMap<string, string>): void {
		for (const [param, value] of values) this.#state.set(param, value)
		this.#publishState()
	}

	#clearState(): void {
		this.#device = undefined
		this.#state.clear()
		this.#publishState()
	}

	#publishState(): void {
		if (!this.#model) return
		this.setVariableValues(variableValues(this.#model, this.#state))
		this.checkFeedbacks()
	}

	#defineFor(model: Model | undefined): void {
		this.#model = model
		this.setVariableDefinitions(variableDefinitions(model))
		this.setActionDefinitions(model ? actionDefinitions(model, this.#runCommand) : {})
		this.setPresetDefinitions(model ? presetDefinitions(model) : {})
		const source = {
			isOnline: () => this.#device !== undefined,
			read: (param: string) => this.#state.get(param),
		}
		this.setFeedbackDefinitions(model ? feedbackDefinitions(model, source) : {})
	}

	#runCommand: RunCommand = async (name, command) => {
		if (!this.#device) {
			this.log('error', `${name}: not sent, the device is not connected`)
			return
		}
		try {
			await command(this.#device)
		} catch (error) {
			this.log('error', `${name}: ${error instanceof Error ? error.message : String(error)}`)
		}
	}
}

runEntrypoint(ModuleInstance, UpgradeScripts)
