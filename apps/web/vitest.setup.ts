/// <reference types="vitest/globals" />
import "@testing-library/jest-dom/vitest";

// jsdom does not implement matchMedia; MantineProvider reads it for the
// color-scheme attribute. Standard Mantine testing setup.
if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  });
}
