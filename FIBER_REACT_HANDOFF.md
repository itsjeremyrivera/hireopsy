# Fiber UI: Angular → React handoff

This document turns the Fiber UI adaptation inside ApplyPulse into a concrete brief for building an official React package with Angular parity and complete documentation.

## Objective

Create `@fiber-ui/react`: a framework-native React implementation of Fiber UI that shares Fiber's semantic tokens, visual language, accessibility expectations, density system, and component behavior with `@fiber-ui/angular`.

The ApplyPulse code is a useful working reference, but it is intentionally app-local. It is not the canonical React package and should not be published as-is.

## Sources of truth

Use these references in this order:

1. Angular Fiber public API: `projects/fiber/src/public-api.ts`
2. Angular component behavior: `projects/fiber/src/lib/<component>/<component>.ts`
3. Shared tokens: `projects/fiber/src/styles/tokens.css`
4. Existing Angular docs, examples, and tests
5. ApplyPulse React reference: `src/components/fiber/index.tsx`
6. ApplyPulse Fiber styling: `src/app/globals.css`

If ApplyPulse and Angular differ, preserve the Angular public contract unless the change is intentionally documented as a cross-framework Fiber API improvement.

Do not move ApplyPulse product tokens such as `--apply-pulse-signal` into Fiber. Product branding belongs to the consumer; Fiber should expose semantic extension points.

## Existing React reference

ApplyPulse currently exercises these primitives:

| React reference | Current contract | Official package target |
| --- | --- | --- |
| `FbButton` | `primary`, `secondary`, `ghost`, `stroke`, `link`; `sm`, `md`, `lg`; loading and disabled states | Match Angular variants, sizing, icon rules, states, and events |
| `FbCard` | `default`, `raised`, `interactive` | Match structure, elevation, interaction, and disabled behavior |
| `FbBadge` | `neutral`, `solid`, `positive`, `warning`, `critical` | Reconcile tone names with the Angular API and document aliases or changes |
| `FbInput` | Label, helper, error, required, native input props | Preserve label/error associations and native form behavior |
| `FbSelect` | Label, helper, error, required, native select props | Match Angular select behavior before adding richer select features |
| `FbTextarea` | Label, helper, error, required, native textarea props | Preserve resize, validation, and form behavior |
| `FbSwitch` | Controlled checked state, label, description, name | Add controlled and uncontrolled modes with stable callback naming |
| `FbDialog` | Controlled open state, title, description, content, footer, Escape/backdrop close | Add complete focus management and composable slots |
| `FbProgress` | Determinate value/max progress bar | Confirm naming and add accessible labeling/indeterminate behavior if Angular supports it |

The Angular public API also includes Alert, Checkbox, Radio Group, Theme, Theme Service, and Theme Lab. Those are part of the initial React parity milestone even if ApplyPulse does not yet use them.

## Cross-framework API rules

Translate framework mechanics while preserving user-facing behavior:

| Angular | React |
| --- | --- |
| Input or input signal | Typed prop |
| Output | Callback prop such as `onValueChange` |
| `ControlValueAccessor` | Controlled and uncontrolled props |
| `ng-content` | `children` or a documented compound-component slot |
| Template reference | Forwarded ref |
| Host binding | DOM props plus internal state attributes |
| Dependency-injected theme service | Context provider plus a small theme hook |

Form controls should support familiar pairs:

- `value`, `defaultValue`, `onValueChange`
- `checked`, `defaultChecked`, `onCheckedChange`
- Native `name`, `required`, `disabled`, `readOnly`, and form submission behavior
- Forwarded refs to the useful interactive element

Avoid Angular terminology in the React docs. Avoid React-specific behavior that makes the two packages feel like different design systems.

## Package structure

A suitable starting shape is:

```text
packages/react/
  src/
    alert/
    badge/
    button/
    card/
    checkbox/
    dialog/
    input/
    radio-group/
    select/
    switch/
    textarea/
    theme/
    index.ts
  package.json
  tsconfig.json
```

Requirements:

- React and React DOM are peer dependencies.
- No Angular runtime or Angular-generated code enters the React package.
- Shared CSS variables come from a single framework-neutral token source.
- Components have per-component exports as well as a documented root export.
- Tree shaking works and importing one component does not pull in the whole library.
- DOM prop forwarding, refs, display names, and type declarations are correct.
- The package supports the same browser baseline as the Angular package.

## Tokens, themes, and customization

- Keep token names semantic: surfaces, content, borders, focus, status, spacing, radius, elevation, typography, motion, and density.
- Verify light and dark themes side by side against the Angular examples.
- Support Fiber density modes consistently; do not hard-code ApplyPulse spacing.
- Preserve visible focus rings and `prefers-reduced-motion` behavior.
- Expose state through stable classes or `data-*` attributes so consumers can extend components without replacing their structure.
- Document which tokens are safe for product-level overrides.

## Accessibility acceptance criteria

Every component must have keyboard and screen-reader behavior documented and tested. At minimum:

- Form controls have programmatic labels and stable helper/error associations.
- Invalid controls use `aria-invalid` and `aria-describedby` correctly.
- Disabled and loading buttons cannot be double-submitted; loading state is announced.
- Checkbox, switch, and radio semantics match their interaction model.
- Radio groups implement arrow-key navigation and a sensible tab stop.
- Dialog traps focus, moves focus inside on open, returns it on close, supports Escape, and prevents background interaction.
- Alert/status announcements use the appropriate live-region behavior without being noisy.
- Focus remains visible in dark, light, high-contrast, and dense modes.
- Automated accessibility checks are backed by manual keyboard verification.

## Documentation deliverables

Use Storybook or the Fiber documentation site to publish:

- One page per component with purpose, anatomy, API, accessibility notes, and examples
- Stories for default, hover, focus, active, disabled, loading, error, dark, light, and each density
- Controlled and uncontrolled React examples where applicable
- An Angular-to-React migration page with side-by-side examples
- A component parity matrix showing implemented, documented, tested, and released status
- Theming and semantic-token customization guidance
- Installation, bundler, TypeScript, and SSR/Next.js guidance
- A changelog and versioning policy shared with the Angular package

## Test plan

- Unit/interaction: Vitest and React Testing Library
- Accessibility: axe plus explicit keyboard/focus tests
- Visual regression: Storybook or Playwright screenshots in every theme and density
- Browser behavior: Playwright for forms, overlays, focus return, and keyboard navigation
- Type tests: public prop inference, ref types, and invalid combinations
- Package tests: ESM/CJS policy as applicable, tree shaking, CSS imports, and Next.js SSR

## Initial delivery order

1. Extract and publish framework-neutral tokens.
2. Establish package build, exports, tests, Storybook, and CI.
3. Port Button, Card, Badge, Input, Select, Textarea, and Switch.
4. Port Checkbox, Radio Group, Alert, Dialog, and theme utilities.
5. Complete parity tests against Angular and publish the migration guide.
6. Add advanced components only after the core parity milestone is stable.

Potential later components already identified in Fiber planning include Date Picker, Auto Complete, Multi Select, Slider, Data Table, Tree Table, Virtual Scroller, Stepper, Tree, Drawer, Popover, File Upload, navigation, and richer progress patterns.

## Definition of done

A component is complete only when it:

- Matches the agreed Angular visual and behavioral contract
- Has a typed, idiomatic React API
- Supports controlled/uncontrolled behavior where relevant
- Passes interaction, accessibility, visual, and type tests
- Works in dark/light themes and every supported density
- Has complete public documentation and migration examples
- Is exported from the package without unnecessary bundle cost
- Has no ApplyPulse-specific product styles or assumptions

Before publishing, decide and document Fiber's license. The current Angular package metadata is `UNLICENSED`; the React package should not be released publicly with an accidental or conflicting license.

## Ready-to-send agent brief

```text
Build an official @fiber-ui/react package with behavioral and visual parity to the existing @fiber-ui/angular design system.

Read FIBER_REACT_HANDOFF.md first. Treat the Angular public API, component sources, tests, docs, and projects/fiber/src/styles/tokens.css as canonical. Use ApplyPulse's src/components/fiber/index.tsx and Fiber-related styles in src/app/globals.css only as a working React reference, not as production package architecture.

Implement the package as framework-native React + TypeScript with no Angular runtime. Share framework-neutral semantic tokens, support dark/light themes and every Fiber density, use idiomatic controlled/uncontrolled props, forward refs, preserve native form behavior, and meet the accessibility acceptance criteria in the handoff.

Start with the package foundation and core parity set: Button, Card, Badge, Input, Select, Textarea, Switch, Checkbox, Radio Group, Alert, Dialog, and theme utilities. Keep one component per module with tree-shakeable exports. Add Storybook/docs, Angular-to-React side-by-side migration examples, Vitest/React Testing Library coverage, axe and keyboard tests, Playwright visual tests, and a parity matrix.

Do not copy ApplyPulse branding tokens into Fiber. Flag any Angular API inconsistency before changing the cross-framework contract. Do not publish until Fiber's license and package metadata are explicitly decided. At handoff, provide build/test results, the parity matrix, remaining gaps, and a release recommendation.
```
