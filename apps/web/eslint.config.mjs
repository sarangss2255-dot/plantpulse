import plantpulse from "@plantpulse/eslint-config";

const eslintConfig = [
  ...plantpulse,
  {
    ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
];

export default eslintConfig;
