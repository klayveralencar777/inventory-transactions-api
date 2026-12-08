/** @type {import('jest').Config} */
export default {
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.js"],
  transform: { "^.+\.js$": "babel-jest" },
  // Nenhum teste acessa o banco real: todo import de src/database/prisma.js recebe o mock.
  moduleNameMapper: {
    "^(\.{1,2}/)+(.*/)?database/prisma\.js$": "<rootDir>/tests/mocks/prisma.js",
  },
  setupFiles: ["<rootDir>/tests/setup/env.js"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup/jest.setup.js"],
  clearMocks: true,
  collectCoverageFrom: ["src/**/*.js", "!src/docs/**"],
  coverageDirectory: "coverage",
};
