import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { Button } from './Button';

/**
 * CSF3 story template. One file per component.
 *
 * Conventions:
 * - `meta` describes the component; `satisfies Meta<typeof Component>` gives
 *   full type inference on every `args` object below.
 * - `tags: ['autodocs']` generates a Docs page automatically.
 * - Define `args` and `argTypes` once on `meta`; each story only overrides
 *   the props it cares about. Prefer args/controls over hardcoded markup.
 * - One story per meaningful state, not every prop permutation.
 */
const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    // 'centered' | 'padded' | 'fullscreen'
    layout: 'centered',
    docs: {
      description: {
        component: 'Primary call-to-action button with variant, size and state support.',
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
      description: 'Size of the button',
      table: { defaultValue: { summary: 'md' } },
    },
    disabled: { control: 'boolean', description: 'Disables interaction' },
    loading: { control: 'boolean', description: 'Shows a spinner and blocks clicks' },
    // `fn()` (Storybook 8+) creates a spy so the Actions panel logs calls
    // and play functions can assert on them.
    onClick: { action: 'clicked' },
  },
  args: {
    children: 'Button',
    variant: 'primary',
    size: 'md',
    disabled: false,
    loading: false,
    onClick: fn(),
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

// === Default ===
export const Default: Story = {};

// === Variants ===
export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Ghost: Story = { args: { variant: 'ghost' } };

// === States ===
export const Disabled: Story = { args: { disabled: true } };
export const Loading: Story = { args: { loading: true } };

// === Edge cases ===
export const LongLabel: Story = {
  args: { children: 'A button label that is unusually long and may wrap or overflow' },
};

// === Composition: render variants side-by-side ===
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
      <Button {...args} variant="primary">Primary</Button>
      <Button {...args} variant="secondary">Secondary</Button>
      <Button {...args} variant="outline">Outline</Button>
      <Button {...args} variant="ghost">Ghost</Button>
    </div>
  ),
};
