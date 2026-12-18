export default {
	// Only look in tests/, so that the gadget repos cloned into repos/ don't get their own tests run.
	roots: [ '<rootDir>/tests' ],
	transform: {
		'\\.ts$': [ 'ts-jest', {
			tsconfig: {
				module: 'commonjs',
				moduleResolution: 'node10',
				target: 'es2022',
				strict: true,
				esModuleInterop: true,
				isolatedModules: false,
			},
		} ],
	},
};
