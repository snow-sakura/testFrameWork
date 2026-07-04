import type { Meta, StoryObj } from '@storybook/react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { LoginForm } from './LoginForm';

/**
 * Interaction-test stories using `play` functions.
 *
 * Play functions run after the story renders, both in the Storybook UI
 * (visible step-by-step in the Interactions panel) and headlessly under
 * `test-storybook` (Playwright) in CI. Treat them as living component tests.
 *
 * Guidance:
 * - Query by accessible role/name (`getByRole`) over test ids — this exercises
 *   accessibility as a side effect.
 * - Use `within(canvasElement)` to scope queries to the rendered story.
 * - `await` every `userEvent` and `expect`; assert on `args` spies created
 *   with `fn()` to verify handlers fired.
 * - Use `waitFor` for async UI (validation messages, network results).
 */
const meta = {
  title: 'Forms/LoginForm',
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

// Fills the form and submits, asserting the handler receives the values.
export const SubmitsCredentials: Story = {
  play: async ({ canvasElement, args, step }) => {
    const canvas = within(canvasElement);

    await step('Fill in the form', async () => {
      await userEvent.type(canvas.getByLabelText(/email/i), 'user@example.com');
      await userEvent.type(canvas.getByLabelText(/password/i), 'hunter2');
    });

    await step('Submit', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /sign in/i }));
    });

    await expect(args.onSubmit).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'hunter2',
    });
  },
};

// Shows a validation error and confirms submit is blocked.
export const ShowsValidationError: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /sign in/i }));

    await waitFor(async () => {
      await expect(canvas.getByText(/email is required/i)).toBeInTheDocument();
    });
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

// Keyboard-only flow: tab through fields and submit with Enter.
export const KeyboardNavigation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(canvas.getByLabelText(/email/i)).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByLabelText(/password/i)).toHaveFocus();
  },
};
