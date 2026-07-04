/**
 * jscodeshift transform skeleton.
 *
 * Run:
 *   npx jscodeshift -t transform.ts --extensions=ts,tsx --parser=tsx src/
 * Dry-run (print to stdout, write nothing):
 *   npx jscodeshift -t transform.ts --dry --print --parser=tsx src/
 *
 * This template renames an identifier (OLD_NAME -> NEW_NAME) scope-safely and
 * is IDEMPOTENT: a second run is a no-op because the old name no longer matches.
 */
import type { API, FileInfo, Options } from 'jscodeshift';

const OLD_NAME = 'UserService';
const NEW_NAME = 'AuthService';

export default function transform(file: FileInfo, api: API, _options: Options): string | undefined {
  const j = api.jscodeshift;
  const root = j(file.source);

  // --- Idempotency / quick-bail guard -------------------------------------
  // If the file never references the old name, skip it entirely. This keeps
  // re-runs cheap and prevents accidental double-application.
  const targets = root.find(j.Identifier, { name: OLD_NAME });
  if (targets.size() === 0) return undefined;

  // --- Track whether we actually changed anything -------------------------
  let dirty = false;

  targets.forEach((path) => {
    // Scope-awareness: skip identifiers that are NOT the symbol we mean
    // (e.g. an object property key, or a shadowing local). Refine these
    // guards to match the precise construct you intend to rewrite.
    const parent = path.parent.node;
    if (parent.type === 'MemberExpression' && parent.property === path.node && !parent.computed) {
      return; // obj.UserService property access - leave to a dedicated rule if needed
    }
    if (parent.type === 'Property' && parent.key === path.node && !parent.computed) {
      return; // { UserService: ... } object key
    }

    path.node.name = NEW_NAME;
    dirty = true;
  });

  // Example: also rewrite the import specifier source if it matches.
  root
    .find(j.ImportDeclaration)
    .filter((p) => typeof p.node.source.value === 'string' && p.node.source.value.includes('user-service'))
    .forEach((p) => {
      p.node.source.value = (p.node.source.value as string).replace('user-service', 'auth-service');
      dirty = true;
    });

  // Return undefined when nothing changed so jscodeshift reports "unmodified".
  return dirty ? root.toSource({ quote: 'single' }) : undefined;
}

// Tell jscodeshift which parser to use (override with --parser on the CLI).
export const parser = 'tsx';
