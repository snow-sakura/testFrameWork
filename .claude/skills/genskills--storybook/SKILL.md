---
name: genskills:storybook
description: >
  Generate Storybook stories for UI components with variants, controls, and docs.
  Triggers on: "storybook", "generate stories", "add story", "component stories",
  "storybook setup".
user-invocable: true
argument-hint: "[component-path or 'setup' or 'all'] [--format csf3|csf2] [--with-tests] [--with-docs]"
allowed-tools: "Read, Write, Edit, Grep, Glob, Bash(npm *), Bash(npx *), Bash(pnpm *), Bash(yarn *), Bash(git diff*)"
genskills-version: "1.5.0"
genskills-category: "documentation"
genskills-depends: []
---

# Storybook

Generate Storybook stories for UI components - variants, controls, autodocs, and interaction tests - as living documentation that doubles as a test suite.

## Core Principles

Internalize these before generating any story:

1. **One story per meaningful state, not per permutation.** Capture Default, each variant, and each distinct state (loading, error, empty, disabled). Skip the combinatorial explosion - that is what controls are for.
2. **CSF3 is the default format.** Object-based stories with `satisfies Meta<typeof Component>` give type-safe `args`, less boilerplate, and first-class autodocs/play support. Only fall back to CSF2 when the project is pinned to an older Storybook.
3. **Stories are living docs *and* tests.** Every story renders in the docs page, and `play` functions turn the same story into an interaction test that runs headlessly in CI. Write stories that earn their keep on both fronts.
4. **Args and controls over hardcoded markup.** Expose props through `args`/`argTypes` so reviewers can manipulate them live. Hardcode only when a state cannot be reached through props (composition, providers).
5. **Accessibility and interaction are tested, not assumed.** Query by accessible role/name in play functions, and gate CI on the a11y addon. If a component cannot be driven by keyboard or screen reader, the story should expose that.
6. **Mock the boundary, not the component.** Use MSW for network calls and decorators for context (theme, router, i18n) so a story renders deterministically without a real backend.

---

## Process

### Step 0: Load Context
- Check `CLAUDE.md` for component documentation conventions
- Check `${CLAUDE_SKILL_DIR}/_config.json` for preferences
- Check for existing `.storybook/` configuration directory
- Find existing story files to match established patterns (format, naming, structure)

### Step 1: Parse Arguments
Parse `$ARGUMENTS`:
- First positional: component path, "setup", or "all"
- `--format`: story format - "csf3" (default, object-based) | "csf2" (arrow function)
- `--with-tests`: include Storybook interaction tests (play functions)
- `--with-docs`: include MDX documentation page alongside stories
- `--changed`: generate stories for recently changed components (`git diff --name-only HEAD~1`)
- `--dry-run`: list components that need stories without generating

### Step 2: Setup (if `setup` or Storybook not installed)

Check if Storybook is already configured:
```bash
ls .storybook/main.ts .storybook/main.js 2>/dev/null
```

If not installed:
```bash
npx storybook@latest init
```

If already initialized, verify configuration supports the project:

| Check | How |
|---|---|
| Framework addon | `.storybook/main.ts` → `framework` field matches project (React, Vue, Svelte, Angular, Web Components) |
| TypeScript | `.storybook/main.ts` → `typescript` config present |
| CSS/Styling | Tailwind, CSS modules, styled-components, Emotion configured in preview |
| Path aliases | `webpackFinal` or `viteFinal` matches tsconfig `paths` |
| Theme provider | Global decorators in `.storybook/preview.ts` wrap stories with theme/i18n |
| Addons | Essential addons installed: `@storybook/addon-essentials`, a11y addon |

**Recommend addons if missing:**
```bash
npm install -D @storybook/addon-a11y           # Accessibility checks
npm install -D @storybook/addon-interactions    # Interaction testing
npm install -D @storybook/addon-coverage        # Coverage reporting
```

### Step 3: Discover Components (if `all`)
Find components that need stories:

```bash
# Find all component files
# Glob: **/*.tsx, **/*.vue, **/*.svelte (excluding test/story files)

# Find existing stories
# Glob: **/*.stories.tsx, **/*.stories.ts, **/*.stories.mdx
```

**Missing stories = component files without corresponding story files.**

Report:
```
Found N components, M have stories, K need stories:
- src/components/Button.tsx - ✓ has story
- src/components/Modal.tsx - ✗ needs story
- src/components/DataTable.tsx - ✗ needs story
```

### Step 4: Analyze Component
For each target component:

**1. Extract component API:**
- Props interface/type with defaults, required/optional, JSDoc descriptions
- Component variants (via props like `variant`, `size`, `color`, `intent`)
- Slots/children patterns (React children, Vue slots, Svelte slots)
- Event handlers (`onClick`, `onChange`, `onSubmit`, custom events)
- Ref forwarding (`forwardRef`, `useImperativeHandle`)

**2. Identify states:**
- Loading/skeleton state
- Error state
- Empty state
- Disabled state
- Active/selected state
- Hover/focus states (for interaction tests)

**3. Find existing usage:**
- Search codebase for how the component is used
- Identify common prop combinations
- Typical children/content patterns
- Context providers needed (theme, i18n, router, auth)

**4. Check related components:**
- Compound components (`Tabs` + `Tab` + `TabPanel`)
- Associated types and enums
- Parent/child relationships

### Step 5: Generate Story File

Create `<ComponentName>.stories.tsx` (or `.stories.ts` for non-JSX):

**Template:** `templates/Component.stories.tsx`
A complete CSF3 starting point: typed `meta`, `argTypes`/`args`, variant + state + edge-case + composition stories.

**CSF3 format (default - recommended):**
```typescript
import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, within } from '@storybook/test';
import { ComponentName } from './ComponentName';

const meta = {
  title: 'Components/ComponentName',
  component: ComponentName,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',  // or 'padded' or 'fullscreen'
    docs: {
      description: {
        component: 'Brief description of the component and its purpose.',
      },
    },
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost'],
      description: 'Visual style variant',
      table: { defaultValue: { summary: 'primary' } },
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Size of the component',
      table: { defaultValue: { summary: 'md' } },
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the component is disabled',
    },
    onClick: { action: 'clicked' },
  },
  args: {
    children: 'Button Text',
    variant: 'primary',
    size: 'md',
    onClick: fn(),
  },
} satisfies Meta<typeof ComponentName>;

export default meta;
type Story = StoryObj<typeof meta>;

// === Default ===
export const Default: Story = {};

// === Variants ===
export const Primary: Story = {
  args: { variant: 'primary' },
};

export const Secondary: Story = {
  args: { variant: 'secondary' },
};

export const Outline: Story = {
  args: { variant: 'outline' },
};

// === States ===
export const Disabled: Story = {
  args: { disabled: true },
};

export const Loading: Story = {
  args: { loading: true },
};

// === Edge Cases ===
export const LongText: Story = {
  args: { children: 'This is a very long button label that might overflow' },
};

export const Empty: Story = {
  args: { children: '' },
};

// === Composition ===
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
      <ComponentName {...args} variant="primary">Primary</ComponentName>
      <ComponentName {...args} variant="secondary">Secondary</ComponentName>
      <ComponentName {...args} variant="outline">Outline</ComponentName>
      <ComponentName {...args} variant="ghost">Ghost</ComponentName>
    </div>
  ),
};

export const AllSizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
      <ComponentName {...args} size="sm">Small</ComponentName>
      <ComponentName {...args} size="md">Medium</ComponentName>
      <ComponentName {...args} size="lg">Large</ComponentName>
    </div>
  ),
};
```

**With interaction tests (`--with-tests`):**

**Template:** `templates/play-function-test.stories.tsx`
Play-function stories that fill a form, assert validation, and verify keyboard navigation - runnable in the UI and headlessly via `test-storybook`.

`play` functions run after the story mounts. They appear step-by-step in the **Interactions** panel and run headlessly in CI under `test-storybook` (Playwright). The same story is simultaneously documentation and a test.

```typescript
export const ClickTest: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button');
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const KeyboardNavigation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button');
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
  },
};
```

**Play-function rules:**
- Query by accessible role/name (`getByRole('button', { name: /save/i })`) over test ids - this exercises accessibility for free.
- `await` every `userEvent` and `expect`; missing awaits cause flaky, out-of-order assertions.
- Scope queries with `within(canvasElement)` so they do not leak into the docs chrome.
- Use `waitFor` / `findBy*` for async UI (debounced validation, fetched data).
- Group multistep flows with `step('label', async () => { ... })` for a readable Interactions timeline.
- Assert on `fn()` spies passed through `args` to confirm callbacks fired with the right payload.

**Visual regression (Chromatic):** play functions verify behavior, not pixels. Pair them with a visual snapshot tool. Chromatic snapshots every story on each push:
```bash
npx chromatic --project-token=<token>     # or via the Chromatic GitHub Action
```
Use `parameters: { chromatic: { disableSnapshot: true } }` for non-visual stories, and `delay` / `pauseAnimationAtEnd` to stabilize animated components.

**Story generation rules:**
- One story per meaningful variant/state combination (not every permutation)
- Include `Default` story with sensible defaults
- Use `argTypes` for all controllable props with descriptions
- Use `fn()` (Storybook 8+) or `action()` for event handlers
- Add composition stories showing variants side-by-side
- Include edge cases: long text, empty content, overflow, loading, error
- Add decorators for required context (theme, i18n, router providers)
- Use `satisfies Meta` for type safety (Storybook 7+)
- Use `tags: ['autodocs']` for auto-generated documentation

### Step 6: Handle Special Cases

**Components requiring providers (decorators):**

Decorators wrap a story with extra markup or context. Apply them at story, component (`meta.decorators`), or global (`preview.ts`) scope - put cross-cutting providers (theme, router, i18n) globally and component-specific ones on `meta`.

```typescript
const meta = {
  decorators: [
    (Story) => (
      <ThemeProvider theme={defaultTheme}>
        <RouterProvider>
          <Story />
        </RouterProvider>
      </ThemeProvider>
    ),
  ],
};
```

**API mocking with MSW:** components that fetch data should not hit a real backend. Use `msw-storybook-addon` to intercept requests deterministically per story:
```typescript
import { http, HttpResponse } from 'msw';

export const Loaded: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get('/api/users', () =>
          HttpResponse.json([{ id: 1, name: 'Ada Lovelace' }]),
        ),
      ],
    },
  },
};

export const ErrorState: Story = {
  parameters: {
    msw: { handlers: [http.get('/api/users', () => new HttpResponse(null, { status: 500 }))] },
  },
};
```
Initialize the worker and register `mswLoader` once in `preview.ts` (see template below).

**Accessibility checks (addon-a11y):** the a11y addon runs axe-core against each story and reports violations in the Accessibility panel. Gate CI by setting `a11y: { test: 'error' }` in `preview.ts`, and override per story where a known limitation exists:
```typescript
export const Decorative: Story = {
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
};
```

**Compound components:**
```typescript
export const TabsExample: Story = {
  render: () => (
    <Tabs defaultValue="tab1">
      <TabList>
        <Tab value="tab1">Tab 1</Tab>
        <Tab value="tab2">Tab 2</Tab>
      </TabList>
      <TabPanel value="tab1">Content 1</TabPanel>
      <TabPanel value="tab2">Content 2</TabPanel>
    </Tabs>
  ),
};
```

**Form components:**
```typescript
export const WithValidation: Story = {
  args: { error: 'This field is required' },
};

export const InForm: Story = {
  render: (args) => (
    <form onSubmit={(e) => e.preventDefault()}>
      <ComponentName {...args} />
      <button type="submit">Submit</button>
    </form>
  ),
};
```

**Responsive components:**
```typescript
export const Mobile: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
};
```

**Dark mode:**
```typescript
export const DarkMode: Story = {
  parameters: {
    backgrounds: { default: 'dark' },
  },
  decorators: [(Story) => <div className="dark"><Story /></div>],
};
```

### Step 6b: Global Configuration (preview.ts)

Cross-cutting concerns belong in `.storybook/preview.ts`, not repeated in every story: global parameters (backgrounds, layout, a11y), global decorators (theme/i18n providers), `globalTypes` (toolbar toggles), and loaders (MSW).

**Template:** `templates/preview.ts`
A `preview.ts` wiring up global decorators, a theme toolbar toggle, backgrounds, MSW loader, and a11y-as-error.

### Step 6c: Framework Specifics

The CSF3 shape is identical across frameworks; only the import path and render syntax differ.

| Framework | Meta import | Notes |
|---|---|---|
| **React** | `@storybook/react` | JSX in `render`; `fn()` for handler spies; `@storybook/react-vite` for Vite projects. |
| **Vue 3** | `@storybook/vue3` | `render` returns `{ components, setup, template }`; bind args via `v-bind="args"`; emits map to `argTypes` actions. |
| **Svelte** | `@storybook/svelte` | Native CSF works; for slots/snippets use `@storybook/addon-svelte-csf` (`<Story>` in `.stories.svelte`). |
| **Angular** | `@storybook/angular` | `component` is the class; pass inputs via `args`, wire providers/declarations with `applicationConfig` / `moduleMetadata` decorators. |
| **Web Components** | `@storybook/web-components` | `render` returns a `lit-html` template; args map to attributes/properties. |

Detect the framework from `.storybook/main.ts` → `framework` and from package dependencies; match the discovered project rather than defaulting to React.

### Step 7: Generate MDX Docs (if --with-docs)
Create `<ComponentName>.mdx` alongside the story:

```mdx
import { Meta, Canvas, Controls, Story } from '@storybook/blocks';
import * as ComponentStories from './ComponentName.stories';

<Meta of={ComponentStories} />

# ComponentName

Brief description of the component, when to use it, and design guidelines.

## Usage

```tsx
import { ComponentName } from '@/components/ComponentName';

<ComponentName variant="primary" size="md">
  Click me
</ComponentName>
```

## Variants

<Canvas of={ComponentStories.AllVariants} />

## Props

<Controls />

## Accessibility

- Keyboard navigable via Tab and Enter/Space
- Screen reader announces button label
- Disabled state communicated via `aria-disabled`

## Design Guidelines

- Use Primary for main actions, Secondary for alternative actions
- Limit button text to 2-3 words where possible
```

### Step 8: Verify
```bash
npx storybook build --quiet 2>&1    # Check for build errors
```

If errors occur:
- Fix import paths, missing providers, type errors
- Re-verify after fixes

### Step 9: Report
```
## Stories Generated

### Components
| Component | Stories | Tests | Docs |
|---|---|---|---|
| Button | 8 stories | 2 play tests | ✓ MDX |
| Modal | 5 stories | 1 play test | - |
| DataTable | 6 stories | - | ✓ MDX |

### Story Types Created
| Type | Count |
|---|---|
| Default | N |
| Variants | N |
| States | N |
| Edge cases | N |
| Compositions | N |
| Interaction tests | N |

### Controls Configured
- variant: select - N options
- size: select - N options
- disabled: boolean
- onClick: action

### Verification
- Storybook build: ✓ passed / ✗ errors (details)

### Usage
$ npx storybook dev           # Start dev server
$ npx storybook build         # Build static site
$ npx test-storybook          # Run interaction tests

### Follow-up
- Run `/genskills:accessibility-audit` on components for a11y issues
- Run `/genskills:test-generator` for unit tests alongside stories
- Deploy Storybook to Chromatic or GitHub Pages for team access
```

## Autodocs

Adding `tags: ['autodocs']` to `meta` generates a Docs page per component from `argTypes`, JSDoc, and stories - no MDX required. Customize via `parameters.docs` (description, `story.inline`, `source.type`). Reach for the MDX template (Step 7) only when you need prose, design guidelines, or hand-authored layout beyond the auto page.

## Configuration

This skill reads `${CLAUDE_SKILL_DIR}/_config.json` if present; it does **not** create it. Document the recognized keys for the user and fall back to the defaults below when the file is absent:
- `storyDir`: "adjacent" | "__stories__" - where to place story files (default: "adjacent")
- `format`: "csf3" | "csf2" - story format (default: "csf3")
- `includeA11y`: boolean - add a11y addon checks (default: true)
- `includePlayTests`: boolean - add interaction tests (default: false)
- `includeDocs`: boolean - generate MDX documentation (default: false)
- `includeResponsive`: boolean - add mobile/tablet viewport stories (default: false)
- `includeDarkMode`: boolean - add dark mode variant stories (default: false)
- `layout`: "centered" | "padded" | "fullscreen" - default story layout (default: "centered")
