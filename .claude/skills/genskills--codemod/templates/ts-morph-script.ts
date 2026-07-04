/**
 * ts-morph project-wide transform skeleton.
 *
 * ts-morph wraps the TypeScript compiler, so renames and reference lookups are
 * TYPE-AWARE: they follow re-exports, resolve overloads, and respect scope -
 * things a purely syntactic tool cannot do reliably.
 *
 * Run:
 *   npx tsx ts-morph-script.ts                 # apply
 *   DRY_RUN=1 npx tsx ts-morph-script.ts       # print intended changes, write nothing
 */
import { Project, SyntaxKind } from 'ts-morph';

const DRY_RUN = process.env.DRY_RUN === '1';
const OLD_NAME = 'UserService';
const NEW_NAME = 'AuthService';

const project = new Project({
  tsConfigFilePath: 'tsconfig.json', // loads the real program: types, paths, lib
});

let renamed = 0;

for (const sourceFile of project.getSourceFiles()) {
  // Skip generated / vendored files.
  const path = sourceFile.getFilePath();
  if (path.includes('/node_modules/') || path.endsWith('.generated.ts')) continue;

  // Find the declaration by name and rename through the language service.
  // .rename() updates EVERY reference across the project, including
  // re-exports and imports - this is the type-aware advantage over regex.
  const decl =
    sourceFile.getClass(OLD_NAME) ??
    sourceFile.getInterface(OLD_NAME) ??
    sourceFile.getTypeAlias(OLD_NAME) ??
    sourceFile.getFunction(OLD_NAME);

  if (!decl) continue;

  // Idempotency: if the new name already exists, assume migrated and skip.
  if (project.getSourceFiles().some((f) => f.getClass(NEW_NAME) || f.getInterface(NEW_NAME))) {
    continue;
  }

  if (DRY_RUN) {
    const refs = decl.findReferences().flatMap((r) => r.getReferences());
    console.log(`Would rename ${OLD_NAME} -> ${NEW_NAME} (${refs.length} references) in ${path}`);
  } else {
    decl.rename(NEW_NAME);
    renamed++;
  }
}

// Example of a structural edit that is NOT a simple rename: append an argument
// to every call of a function. Shown to illustrate node-level mutation.
// for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) { ... }

if (!DRY_RUN) {
  project.saveSync();
  console.log(`Renamed ${renamed} declaration(s) and all their references.`);
} else {
  console.log('Dry run complete - no files written.');
}
