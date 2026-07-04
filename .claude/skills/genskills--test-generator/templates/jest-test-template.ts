// Jest / Vitest test template (TypeScript)
// Vitest: replace `jest` with `vi` and import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
//
// Structure follows Arrange-Act-Assert. Test names describe BEHAVIOR, not implementation.

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { functionUnderTest } from '../src/module';

// Mock external boundaries only (HTTP, DB, filesystem) - never internal pure functions.
jest.mock('../src/external-service', () => ({
  fetchRemote: jest.fn(),
}));

describe('ModuleName', () => {
  describe('functionUnderTest', () => {
    beforeEach(() => {
      // Arrange shared state. Reset mocks for isolation.
      jest.clearAllMocks();
    });

    afterEach(() => {
      // Tear down side effects (timers, listeners, temp files).
      jest.restoreAllMocks();
    });

    // --- Happy path ---
    it('returns the expected total when given valid line items', () => {
      // Arrange
      const input = [{ price: 10 }, { price: 5 }];
      // Act
      const result = functionUnderTest(input);
      // Assert
      expect(result).toBe(15);
    });

    // --- Edge cases ---
    it('returns 0 for an empty list', () => {
      expect(functionUnderTest([])).toBe(0);
    });

    it.each([
      [null, 0],
      [undefined, 0],
      [[{ price: 0 }], 0],
    ])('handles boundary input %p -> %p', (input, expected) => {
      expect(functionUnderTest(input as never)).toBe(expected);
    });

    // --- Error cases ---
    it('throws TypeError when an item is missing a price', () => {
      expect(() => functionUnderTest([{} as never])).toThrow(TypeError);
    });

    // --- Async behavior ---
    it('resolves with the remote value on success', async () => {
      await expect(functionUnderTest([])).resolves.toBeDefined();
    });

    it('rejects when the remote call fails', async () => {
      await expect(functionUnderTest([])).rejects.toThrow(/network/i);
    });
  });
});
