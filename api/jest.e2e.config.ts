export default {
  displayName: 'api-e2e',
  preset: '../jest.preset.js',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/test/auth-email-flow.e2e-spec.ts', '<rootDir>/test/league-rules-lock.e2e-spec.ts', '<rootDir>/test/seed-admin-settings.e2e-spec.ts', '<rootDir>/test/predictions-reveal.e2e-spec.ts'],
  testTimeout: 60_000,
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
};
