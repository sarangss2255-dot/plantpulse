# PlantPulse Mobile

Expo (SDK 58) + NativeWind mobile client for PlantPulse, consuming the shared
`@plantpulse/api-client` contract package.

Setup (pnpm workspace, no standalone installs) and environment details live in the root
[README](../../README.md) and [docs/SETUP.md](../../docs/SETUP.md).

```bash
pnpm --filter mobile start      # Expo dev server
pnpm --filter mobile test       # jest
pnpm --filter mobile lint       # eslint
pnpm --filter mobile typecheck  # tsc --noEmit
```
