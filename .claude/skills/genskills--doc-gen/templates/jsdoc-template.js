/**
 * ============================================================================
 * JSDoc / TSDoc reference template
 * ----------------------------------------------------------------------------
 * Copy the block that matches what you are documenting. Delete tags you do not
 * need - an empty `@param` is worse than no `@param`. Prefer TSDoc tags
 * (`@remarks`, `@typeParam`, `@defaultValue`) in TypeScript projects so
 * `typedoc` and `api-extractor` can parse them; prefer classic JSDoc tags
 * (`@param {type}`, `@returns {type}`) in plain JavaScript so editors and
 * `jsdoc`/`eslint-plugin-jsdoc` can infer types.
 * ============================================================================
 */

// --- Function (JSDoc, JavaScript - types live in the tags) ------------------

/**
 * Short, imperative one-line summary that completes "This function will...".
 *
 * Longer prose explaining WHY this exists and any non-obvious behavior:
 * caching, retries, side effects, ordering guarantees, thread/async safety.
 * Document edge cases here (empty input, null, boundary values).
 *
 * @param {string} userId - The user's unique identifier.
 * @param {Object} [options] - Optional resolution settings.
 * @param {boolean} [options.includeInherited=true] - Include inherited grants.
 * @param {('billing'|'admin'|'read')} [options.scope] - Restrict to one scope.
 * @returns {Promise<PermissionSet>} Resolved permissions with grant sources.
 * @throws {UserNotFoundError} When the user id does not exist.
 * @throws {ServiceError} When the permission backend is unreachable.
 *
 * @example
 * const perms = await resolvePermissions('usr_123', { scope: 'billing' });
 * if (perms.has('billing:write')) save();
 *
 * @see RoleService
 * @since 2.3.0
 */
async function resolvePermissions(userId, options) {}

// --- Function (TSDoc, TypeScript - types come from the signature) -----------

/**
 * Short, imperative one-line summary.
 *
 * @remarks
 * Use `@remarks` for the detailed explanation in TSDoc. Do NOT repeat the
 * parameter types - the compiler already has them. Describe meaning instead.
 *
 * @typeParam T - The element type held by the collection.
 * @param items - Elements to page over; must be pre-sorted by `key`.
 * @param pageSize - Items per page; must be `>= 1`.
 * @returns A lazy iterator yielding one page array at a time.
 * @throws {@link RangeError} When `pageSize < 1`.
 *
 * @example
 * ```ts
 * for (const page of paginate(rows, 50)) render(page);
 * ```
 *
 * @defaultValue pageSize defaults to 25 when omitted.
 * @public
 */
// export function paginate<T>(items: T[], pageSize = 25): Iterable<T[]> {}

// --- Class ------------------------------------------------------------------

/**
 * One-line summary of the class responsibility.
 *
 * @remarks
 * State the lifecycle/usage pattern: singleton, factory-created, or directly
 * instantiated. Note invariants the caller must uphold.
 *
 * @example
 * ```ts
 * const cache = new LruCache<string, User>({ max: 1000 });
 * cache.set('usr_1', user);
 * ```
 */
// class LruCache<K, V> {}

// --- Deprecation ------------------------------------------------------------

/**
 * @deprecated Since 3.0.0. Use {@link resolvePermissions} instead; this wrapper
 * will be removed in 4.0.0. Migration: pass `{ scope }` instead of `scopeId`.
 */
// function getPerms(userId, scopeId) {}
