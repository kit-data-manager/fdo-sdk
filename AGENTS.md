# AGENTS.md

## Layout & commands

pnpm monorepo (`packages/*`) orchestrated by Nx. Packages:

| package                 | name                    | depends on (workspace)                                                               |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------ |
| `packages/primitives`   | `@fdo-sdk/primitives`   | —                                                                                    |
| `packages/simple-types` | `@fdo-sdk/simple-types` | `primitives`                                                                         |
| `packages/mapping`      | `@fdo-sdk/mapping`      | `primitives`                                                                         |
| `packages/handle.net`   | `@fdo-sdk/handle.net`   | `primitives`                                                                         |
| `packages/validator`    | `@fdo-sdk/validator`    | `primitives`, `handle.net`                                                           |
| `packages/codegen`      | `@fdo-sdk/codegen`      | `primitives`                                                                         |
| `packages/testing`      | `@fdo-sdk/testing`      | `primitives`, `handle.net`, `validator`                                              |
| `packages/docs`         | `@fdo-sdk/docs`         | `primitives`, `mapping`, `simple-types`, `handle.net`, `validator` (devDependencies) |
| `packages/playground`   | `@fdo-sdk/playground`   | `primitives`, `mapping`, `simple-types`                                              |

`packages/playground` is private and built with Vite rather than tsdown. `packages/testing` is a build-and-run script with no test script; `packages/docs` also has no test script. `packages/testing` does not have a package README yet.

Run workspace commands from the repo root:

- `pnpm build` — `nx run-many -t build` for every package, executed in dependency order (dependencies are built first). `pnpm build:stream` prints interleaved output instead of buffered per-package output.
- `pnpm test` — `nx run-many -t test`; only packages that define a `test` script run. Inside a package, `pnpm test` is still vitest (coverage via v8 is enabled by default). Use `pnpm test -- ...` / edit `tests/**/*.test.ts` for focused runs; `pnpm test:watch` for watch mode.
- `pnpm exec nx show projects` — list workspace packages.
- `pnpm exec nx run <pkg>:<script>` — run one script in one package.
- `pnpm --filter @fdo-sdk/testing build-and-run` — build and run the manual end-to-end check script.

Ordering lives in `nx.json`: the `build` target has `dependsOn: ["^build"]`, so a package always builds after its workspace dependencies. Build and test results are cached in `.nx/` (gitignored). Package discovery comes from `pnpm-workspace.yaml` rather than `package.json#workspaces`.

For the library packages, `pnpm build` is `tsc --noEmit` then `tsdown`, emitting a single bundle to `dist/index.mjs`. Source changes do not reach consumers until this runs; package `exports` points at `./dist/index.mjs`. Exceptions: `packages/playground` builds with `tsc --noEmit && vite build`, `packages/docs` runs TypeDoc (HTML + Markdown), and `packages/testing` is a `build-and-run` script. No lint config or script exists. Prettier (root-only dependency, root `.prettierrc`: tabWidth 4, no semicolons, double quotes) is the only format tool.

## Code conventions

- TS is strict with `verbatimModuleSyntax`/`isolatedModules`: type-only imports MUST use `import type`.
- Relative imports must end in `.js` even though files are `.ts` (node16/nodenext resolution), e.g. `../types.js`. Cross-package imports use `@fdo-sdk/<package>` and are declared as workspace dependencies.
- Public surface is `src/index.ts`, which re-exports `types.js`, `interfaces/`, `impl/`, and (in primitives) `type-system/` and `utils.js`.
- Interfaces/types have no prefix (`FDORecord`, `FDOGraph`, `ProfileDef`, `AttributeDef`, `PublishAdapter`, `ResolveAdapter`, `RecordConverter`, `Validator`, `MappingContext`, `FDO_SDK_CodeGenerator`). Implementations are `Default`-prefixed classes in `src/impl/` (`DefaultFDORecord`, `DefaultLocalFDORecord`, `DefaultMappingContext`, `DefaultValidator`, `DefaultRecordConverter`, `DefaultCodeGenerator`, `DefaultGraphResolver`). Strategy- or backend-named classes are used for the graph and adapters (`LocalFDOGraph`, `PublishedFDOGraph`, `LocalTestingBackend`, `HandleNetResolver`). `Attribute` and `Profile` are factory objects in `src/impl/` (`Attribute.makeSyntax`, `Profile.make`, ...).
- Core types (`PID`, `LocalID`, `ReferenceDeclaration`, marker types, ...) live in `src/types.ts`; attribute value, cardinality and definition types (`AttributeType`, `AttributeDef`, `CardinalityType`, ...) live in `src/interfaces/AttributeDef.ts`.
- The FDO core attributes and profiles live in `src/type-system/` (`TypeAttribute`, `ProfileAttribute`, `RootProfile`, `CoreAttributes`, `CoreProfiles`, ...). `packages/mapping` keeps backends in `src/impl/backends/`.

## Documentation

`packages/docs` builds a single TypeDoc site (output in `packages/docs/generated`, gitignored) and a Markdown version (`packages/docs/generated-md`, gitignored) covering several packages: currently `primitives`, `mapping`, `simple-types`, `handle.net` and `validator`. It runs as one TypeDoc project with several entry points, so cross-package type references are rendered as links:

- `packages/docs/src/<package>.ts` — one thin entry point per documented package; it re-exports the package's public API (`export * from "@fdo-sdk/<package>"`) and determines the module name in the generated site.
- `packages/docs/typedoc.json` (HTML) and `packages/docs/typedoc.markdown.json` (Markdown) — list those entry points.
- `packages/docs/tsconfig.json` — extends the primitives tsconfig and maps `@fdo-sdk/*` to the package _sources_ via `paths`, so referenced types are documented (and linkable) instead of being treated as external.

To document another package: add `src/<package>.ts`, add it to `entryPoints` in both TypeDoc configs, add a `paths` and `include` entry in the docs `tsconfig.json`, and add it to the docs package's `devDependencies`.

## Testing

- Vitest tests live in `tests/*.test.ts` (node environment). Tests import their own package's source via relative imports from `../src/...` (e.g. `../src/index.js`) and other workspace packages by name (`@fdo-sdk/primitives`), which resolves to their built `dist/` — this is why the `test` target depends on `^build`. Never import a package's own code from `dist`.
- Coverage (v8) is enabled for packages with a `vitest.config.ts`; no threshold is enforced, but keep touched code covered.
- Never use type casts (`as`) or `@ts-ignore`/`@ts-expect-error` in tests — they hide real type issues. If a test case cannot be expressed with the current types, fix the source types instead of silencing the error. The only exception is mocking: constructing a test double that the type system cannot represent honestly (e.g. a published record fixture).
