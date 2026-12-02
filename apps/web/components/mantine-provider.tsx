"use client";

import type { MantineColorsTuple, MantineThemeOverride } from "@mantine/core";
import { MantineProvider } from "@mantine/core";
import { tokens } from "@plantpulse/design-tokens";
import type { ReactNode } from "react";

type Rgb = readonly [red: number, green: number, blue: number];

function parseHex(hex: string): Rgb {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

function toHex([red, green, blue]: Rgb): string {
  return `#${[red, green, blue]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Linear mix between two token colours; `weight` is how much of `to` is used. */
function mix(from: string, to: string, weight: number): string {
  const [fromRed, fromGreen, fromBlue] = parseHex(from);
  const [toRed, toGreen, toBlue] = parseHex(to);
  const channel = (start: number, end: number) =>
    Math.round(start + (end - start) * weight);

  return toHex([
    channel(fromRed, toRed),
    channel(fromGreen, toGreen),
    channel(fromBlue, toBlue),
  ]);
}

const primary = tokens.color.primary;

/**
 * Mantine expects a 10-shade scale (lightest → darkest) per colour. The scale
 * is derived from the token primary colour only — lighter shades are mixed
 * toward the token background, darker shades toward the token foreground.
 */
const primaryScale: MantineColorsTuple = [
  mix(primary, tokens.color.background, 6 / 7),
  mix(primary, tokens.color.background, 5 / 7),
  mix(primary, tokens.color.background, 4 / 7),
  mix(primary, tokens.color.background, 3 / 7),
  mix(primary, tokens.color.background, 2 / 7),
  mix(primary, tokens.color.background, 1 / 7),
  primary,
  mix(primary, tokens.color.foreground, 1 / 4),
  mix(primary, tokens.color.foreground, 1 / 2),
  mix(primary, tokens.color.foreground, 3 / 4),
];

const theme: MantineThemeOverride = {
  primaryColor: "pp",
  colors: { pp: primaryScale },
  defaultRadius: tokens.radius.md,
  fontFamily: tokens.font.sans,
};

/**
 * App-wide Mantine provider mapped to `@plantpulse/design-tokens`.
 *
 * The Mantine CSS reset stays disabled: Mantine v9 has no `cssReset` prop — its
 * reset lives in `@mantine/core/styles/baseline.css`, which `./app/mantine.css`
 * deliberately does not import. Tailwind preflight in `globals.css` is the
 * single active reset (Review Focus #1).
 */
export default function AppProvider({ children }: { children: ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}
