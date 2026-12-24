import { generateEslintConfig } from '@companion-module/tools/eslint/config.mjs'

const baseConfig = await generateEslintConfig({
	enableTypescript: true,
})

export default [
	...baseConfig,
	{
		files: ['src/**/*.test.ts', 'src/**/*.testkit.ts'],
		rules: {
			// Tests are not part of the package, so they can use dev dependencies
			'n/no-unpublished-import': 'off',
		},
	},
]
