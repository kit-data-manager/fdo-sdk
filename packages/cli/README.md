# @fdo-sdk/cli

Command line tool for the FDO SDK. It can resolve FDO records, generate
attribute and profile definitions from published definition FDOs, and starts a
placeholder inspector server.

## Build and run

```bash
pnpm build
node packages/cli/dist/index.mjs --help
```

After installing the workspace package, the binary is also available as
`fdo-sdk`.

## Commands

### `resolve`

Resolve a record and print it as pretty-printed JSON to stdout:

```bash
fdo-sdk resolve 21.11155/SDK
fdo-sdk resolve https://hdl.handle.net/21.11155/SDK
```

Only the record itself is resolved; no transitive graph is fetched. Errors go
to stderr and the command exits with status 1.

### `generate`

Generate a TypeScript definitions file containing `ATTRIBUTES` and `PROFILES`
maps from the profile and attribute definition FDOs listed in the config file.
The command looks for `fdo-sdk.yaml` in the working directory, falling back to
`fdo-sdk.yml`:

```yaml
types:
    file: "sdk/types.ts"
    resolvers:
        handle.net:
            - 10.50/500
            - test/test
```

```bash
fdo-sdk generate
```

The configured output file is replaced directly with the output of
`@fdo-sdk/codegen`. Missing parent directories are not created.

PIDs that cannot be resolved or are not profile/attribute definition FDOs are
reported on stderr. Other valid PIDs are still processed; the command exits
with status 1 if any PID failed.

### `inspect`

Start a minimal static HTTP server (work in progress):

```bash
fdo-sdk inspect
fdo-sdk inspect --host 127.0.0.1 --port 8080
```

It serves a placeholder page at `/` and returns 404 for other paths. The
inspector is currently a WIP placeholder and does not yet parse or display FDO
graphs.

## Input classification

There is currently one adapter, handle.net. Inputs are classified on a
best-effort basis:

- `http://` or `https://` URLs on `hdl.handle.net` or `handle.net` are treated
  as handle URLs; the PID is the percent-decoded URL path without its leading
  slash (query and fragment are ignored).
- Bare handle PIDs such as `21.11155/SDK` or `10.1234/foo.bar/baz` are accepted
  directly.
- Anything else is rejected with an error.

## Limitations

- Only handle.net resolution is implemented.
- The inspector only serves a static WIP page.
- The config file currently only supports the `types` section with a `file`
  path and `handle.net` PIDs.
