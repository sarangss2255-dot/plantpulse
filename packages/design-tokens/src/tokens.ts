/**
 * PlantPulse design tokens — single source of truth for color, spacing,
 * radius, and typography. `src/tokens.css` mirrors these values as CSS
 * custom properties (`--pp-*`); keep both files in sync.
 */
export const tokens = {
  color: {
    background: "#ffffff",
    foreground: "#09090b",
    primary: "#2563eb",
    "primary-foreground": "#ffffff",
    secondary: "#f4f4f5",
    "secondary-foreground": "#18181b",
    muted: "#fafafa",
    "muted-foreground": "#71717a",
    accent: "#e4e4e7",
    destructive: "#dc2626",
    border: "#e4e4e7",
    input: "#e4e4e7",
    ring: "#2563eb",
    success: "#16a34a",
    warning: "#d97706",
    "chart-1": "#2563eb",
    "chart-2": "#16a34a",
    "chart-3": "#d97706",
    "chart-4": "#7c3aed",
  },
  space: {
    "1": "0.25rem",
    "2": "0.5rem",
    "3": "0.75rem",
    "4": "1rem",
    "5": "1.25rem",
    "6": "1.5rem",
    "7": "1.75rem",
    "8": "2rem",
    "9": "2.25rem",
    "10": "2.5rem",
    "11": "2.75rem",
    "12": "3rem",
  },
  radius: {
    sm: "0.25rem",
    md: "0.5rem",
    lg: "0.75rem",
    full: "9999px",
  },
  font: {
    sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
    size: {
      xs: "0.75rem",
      sm: "0.875rem",
      base: "1rem",
      lg: "1.125rem",
      xl: "1.25rem",
      "2xl": "1.5rem",
    },
  },
} as const;

export type Tokens = typeof tokens;
