module.exports = {
  preset: "jest-expo",
  moduleNameMapper: {
    "^@plantpulse/design-tokens$": "<rootDir>/../../packages/design-tokens/src/index.ts",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
};
