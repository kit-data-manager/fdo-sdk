# ⚠️ Internal Testing - not ready for use

⚠️ Currently the prefix `21.11101/*` is used in the handle.net resolver instead of `0.FDO/*`

# FDO SDK

A TypeScript SDK for creating, publishing and resolving **FDO Records**
(FAIR Digital Objects) and the graphs they form.

The central package is **`@fdo-sdk/core`**:

- **`@fdo-sdk/core`** defines the FDO model: records whose attributes are
  identified by PIDs, profiles that map readable attribute names to PIDs,
  references between records, and graphs together with the publish/resolve
  adapter interfaces. It also contains continuous mappings from source data to
  FDO records, validation against profiles and attribute definitions, and
  conversion between definition records and typed definitions.

Around it, `@fdo-sdk/handle.net` resolves records from handle.net, and
`@fdo-sdk/codegen` turns a graph of definition records into TypeScript or
JavaScript definitions. `@fdo-sdk/docs` contains the generated API reference
and `@fdo-sdk/playground` is a browser sandbox for trying the SDK without
setting up a project.

## Concepts

- **Record** — a set of attributes, each identified by a PID. Attribute
  definitions describe each attribute's value type, cardinality and
  constraints; values are strings, numbers, booleans or JSON objects, or lists
  of them for multi-value attributes.
- **Local ID vs. PID** — records are created with a `LocalID` that is unique
  in the context of your data or mapping. Publishing assigns the globally
  unique `PID`.
- **Profile** — a named set of attribute definitions. `addProfile()` maps
  readable attribute names to PIDs and checks mandatory attributes and value
  types at compile time.
- **Reference** — a unidirectional or bidirectional edge between records.
  `build()` realizes back-references before publishing.
- **Adapters** — publishing, resolving and graph resolution are interfaces, so
  the SDK does not prescribe a backend. `LocalTestingBackend` is an in-memory
  implementation of the publish and resolve adapters for tests and local
  experiments; `HandleNetResolver` resolves records from handle.net; and
  `DefaultGraphResolver` resolves the transitive closure of a record's
  profiles, attribute definitions and references for validation and conversion.

## Packages

| Package               | Directory             | Purpose                                                                               |
| --------------------- | --------------------- | ------------------------------------------------------------------------------------- |
| `@fdo-sdk/core`       | `packages/core`       | Records, definitions, references, graphs, adapters, mappings, validation, conversion  |
| `@fdo-sdk/handle.net` | `packages/handle.net` | `HandleNetResolver`, a resolve adapter for handle.net                                 |
| `@fdo-sdk/codegen`    | `packages/codegen`    | Generate TypeScript or JavaScript attribute and profile definitions from an FDO graph |
| `@fdo-sdk/cli`        | `packages/cli`        | CLI for generating definitions, resolving records, inspecting graphs                  |
| `@fdo-sdk/docs`       | `packages/docs`       | TypeDoc reference for core and handle.net                                             |
| `@fdo-sdk/playground` | `packages/playground` | Browser playground for the examples (private, not published)                          |

## Install

```bash
pnpm add @fdo-sdk/core
```

## Quick start

### Create and publish records

Records are built in a local graph and published through an adapter. The
example below defines two attributes and a profile, and publishes through the
in-memory `LocalTestingBackend`.

```ts
import {
    Attribute,
    LocalFDOGraph,
    LocalTestingBackend,
    Profile,
    keep,
    reference,
    skip,
} from "@fdo-sdk/core"

const SoftwareLicenseAttribute = Attribute.makeSyntax({
    name: "softwareLicense",
    pid: "0.EXAMPLE/SOFTWARE_LICENSE",
    cardinality: "1..1",
    primitiveDataType: "string",
})
const SoftwareLocationAttribute = Attribute.makeSyntax({
    name: "softwareLocation",
    pid: "0.EXAMPLE/SOFTWARE_LOCATION",
    cardinality: "1..1",
    primitiveDataType: "string",
})
const ReadmeLocationAttribute = Attribute.makeSyntax({
    name: "readmeLocation",
    pid: "0.EXAMPLE/README_LOCATION",
    cardinality: "0..1",
    primitiveDataType: "string",
})
const DataObjectLicenseAttribute = Attribute.makeSyntax({
    name: "dataObjectLicense",
    pid: "0.EXAMPLE/DATA_OBJECT_LICENSE",
    cardinality: "1..1",
    primitiveDataType: "string",
})
const DataObjectLocationAttribute = Attribute.makeSyntax({
    name: "dataObjectLocation",
    pid: "0.EXAMPLE/DATA_OBJECT_LOCATION",
    cardinality: "1..1",
    primitiveDataType: "string",
})
const CreatedWithSoftwareAttribute = Attribute.makeProfileRef({
    name: "createdWithSoftware",
    pid: "0.EXAMPLE/CREATED_WITH_SOFTWARE",
    cardinality: "0..1",
})

const softwareProfile = Profile.make({
    pid: "0.EXAMPLE/SOFTWARE",
    name: "Software",
    attributes: [
        SoftwareLicenseAttribute,
        SoftwareLocationAttribute,
        ReadmeLocationAttribute,
    ],
})
const dataObjectProfile = Profile.make({
    pid: "0.EXAMPLE/DATA_OBJECT",
    name: "Data Object",
    attributes: [
        DataObjectLicenseAttribute,
        DataObjectLocationAttribute,
        CreatedWithSoftwareAttribute,
    ],
})

const backend = new LocalTestingBackend()
const graph = new LocalFDOGraph()

// A record with a profile. skip() leaves an attribute out even though the
// profile declares it.
const software = graph.newRecord("LOCAL/software/climate-tools")
software.addProfile(softwareProfile, {
    softwareLicense: "MIT",
    softwareLocation: "https://github.com/example/climate-tools",
    readmeLocation: skip(),
})

// keep() keeps a value that was set before the profile was applied;
// reference() links to another record.
const measurements = graph.newRecord("LOCAL/data-object/measurements")
measurements.set(DataObjectLicenseAttribute, "CC-BY-4.0")
measurements.addProfile(dataObjectProfile, {
    dataObjectLicense: keep(),
    dataObjectLocation: "https://example.org/data/measurements.nc",
    createdWithSoftware: reference(software),
})

// Realize back-references, then publish: every record receives a PID.
graph.build()
const published = await backend.publishGraph(graph)
console.log(published.asArray())
```

### Map source data to records

A continuous mapping is a pure function of your source data. It fills a fresh
local graph on every run, and `build()` classifies that graph against the
records published by earlier runs.

```ts
import {
    Attribute,
    DefaultMappingContext,
    LocalTestingBackend,
    Profile,
} from "@fdo-sdk/core"

const RepositoryAttribute = Attribute.makeSyntax({
    name: "repository",
    pid: "0.EXAMPLE/REPOSITORY",
    cardinality: "1..1",
    primitiveDataType: "string",
})
const softwareProfile = Profile.make({
    pid: "0.EXAMPLE/SOFTWARE",
    name: "Software",
    attributes: [RepositoryAttribute],
})

const backend = new LocalTestingBackend()
let context: DefaultMappingContext

try {
    // Load what an earlier run published for this mapping, if anything.
    context = await DefaultMappingContext.fromRemoteGraph(
        "TEST/climate-software",
        backend,
    )
} catch {
    // First run: nothing has been published for this mapping yet.
    context = DefaultMappingContext.mint("TEST/climate-software")
}

context.newRecord("LOCAL/software/climate-tools").addProfile(softwareProfile, {
    repository: "https://github.com/example/climate-tools",
})

// create/update/delete against the previously published graph
const result = context.build()
await backend.publishContinuous(result)
```

Running the same mapping again with changed source data produces a fresh set
of create/update/delete operations, and records that are still part of the
mapping keep their PIDs.

## Documentation

The API reference is generated with TypeDoc from `packages/docs`:

```bash
pnpm --filter @fdo-sdk/docs build   # HTML in packages/docs/generated,
                                    # Markdown in packages/docs/generated-md
pnpm --filter @fdo-sdk/docs serve   # serve the HTML locally
pnpm build:pages                    # assemble site/ for GitHub Pages
```

The documentation and the playground are deployed to GitHub Pages by the
`Deploy documentation and playground` workflow on every push to `main`:

- <https://kit-data-manager.github.io/fdo-sdk/> — landing page
- <https://kit-data-manager.github.io/fdo-sdk/api/> — API reference
- <https://kit-data-manager.github.io/fdo-sdk/playground/> — playground

These packages also have a short README with their specific API:

- [`packages/core`](packages/core/README.md)
- [`packages/handle.net`](packages/handle.net/README.md)
- [`packages/codegen`](packages/codegen/README.md)
- [`packages/cli`](packages/cli/README.md)
- [`packages/docs`](packages/docs/README.md)
- [`packages/playground`](packages/playground/README.md)

## Development

Requirements:

- Node.js >= 24
- corepack (ships with Node.js)

Initial setup:

```bash
# automatically installs the pnpm version pinned in package.json
corepack install
corepack enable
# install dependencies
pnpm install
```

Workspace commands:

```bash
pnpm build           # build all packages in dependency order (nx-cached)
pnpm test            # run the tests of all packages that define a test script
pnpm build:pages     # build everything and assemble site/ for GitHub Pages
pnpm build:stream    # same as build, with interleaved output
pnpm test:stream     # same as test, with interleaved output

pnpm --filter @fdo-sdk/core test
pnpm --filter @fdo-sdk/playground dev
```

# Attributions

The packages of this repository are built on the basis of the [FAIR Digital Objects Architecture Specification](https://fairdo-org.github.io/fdo-architecture-spec/) (CC-BY 4.0 License) and may use excerpts of the specification in method and parameter descriptions. These excerpts may be
adapted to read properly in their specific context. This package is not endorsed by the FDO Forum.
