import { test, expect } from "vitest";
import { tokens } from "./tokens";

test("every token category is populated", () => {
  expect(Object.keys(tokens.color).length).toBeGreaterThanOrEqual(18);
  expect(Object.keys(tokens.space).length).toBe(12);
  expect(Object.keys(tokens.radius)).toEqual("sm,md,lg,full".split(","));
  expect(Object.keys(tokens.font.size)).toEqual("xs,sm,base,lg,xl,2xl".split(","));
});

test("no token value is empty", () => {
  const flat = { ...tokens.color, ...tokens.space, ...tokens.radius };
  for (const [k, v] of Object.entries(flat)) expect(v, k).not.toBe("");
});
