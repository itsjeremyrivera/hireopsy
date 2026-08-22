# Fiber UI React reference in ApplyPulse

This directory contains an app-local React adaptation of Fiber UI used to build and validate ApplyPulse. It proves the design language can work in React, but it is not the official `@fiber-ui/react` package.

## Available primitives

```tsx
import {
  FbBadge,
  FbButton,
  FbCard,
  FbDialog,
  FbInput,
  FbProgress,
  FbSelect,
  FbSwitch,
  FbTextarea,
} from "@/components/fiber";
```

Example:

```tsx
<FbCard variant="raised">
  <FbInput
    name="company"
    label="Company"
    helper="The organization receiving your application."
  />
  <FbButton loading={saving}>Save application</FbButton>
</FbCard>
```

The primitives use semantic `fb-*` classes whose current implementation lives in `src/app/globals.css`. Their public types are in `index.tsx`.

## Boundaries

- Keep ApplyPulse-specific color and product decisions outside the Fiber primitives.
- Prefer semantic Fiber tokens over raw colors in component rules.
- Maintain label, description, error, focus, keyboard, and reduced-motion behavior.
- Do not publish this folder as a package or describe it as full Angular parity.
- Use the repository-root `FIBER_REACT_HANDOFF.md` when building the official React package.
