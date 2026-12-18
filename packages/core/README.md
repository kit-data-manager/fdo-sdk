# @fdo-sdk/core

The core model of the SDK. It has no backend and no dependencies: it defines
records, attribute and profile definitions, references and graphs, the
interfaces that connect them to a publishing service, continuous mappings,
validation and conversion.

```bash
pnpm add @fdo-sdk/core
```

## Records

A record is a set of attributes identified by PIDs, plus declared references
to other records. Attribute values can be strings, numbers, booleans or JSON
objects, or lists of them for multi-value attributes.

```ts
import { DefaultLocalFDORecord, type FDORecord } from "@fdo-sdk/core"

const record: FDORecord = DefaultLocalFDORecord.createLocal(
    "LOCAL/publication/1",
)

record.set("attr/title", "FDOs in practice")
record.add("attr/keyword", ["FDO", "metadata"])
record.add("attr/keyword", "reproducibility") // appends

record.has("attr/title") // true
record.get("attr/keyword") // ["FDO", "metadata", "reproducibility"]
```

`DefaultLocalFDORecord.createLocal(localID, pid?)` creates a record with a
local ID and an optional PID. `DefaultFDORecord.create(pid?)` creates a record
without a local ID, e.g. for records that are only known by their PID.

- `set()` replaces all values of an attribute; `add()` appends to existing
  values.
- `get()` returns a deep clone of the value, or `undefined` when the attribute
  is missing. `has()` checks whether an attribute is present.
- `remove()` deletes an attribute. The root attributes `0.FDO/Type`,
  `0.FDO/Profile` and `0.FDO/Data` cannot be removed.
- `asMap()` returns a cloned map of all attributes; `toJSON()` returns a plain
  PID-to-value object; `toString()` prints the record for debugging.
- `addData()` and `addType()` add an attribute and point `0.FDO/Data` or
  `0.FDO/Type` at it. `getData()`, `getType()` and `getProfile()` read the
  root attributes.

The returned record type tracks which attributes are known to be present:
after `set(attr, value)` the record is typed as having `attr`, so `get(attr)`
is no longer optional in TypeScript. `has(attr)` narrows the record type the
same way.

## Attributes

Attributes are defined with the factories of `Attribute`. Definitions carry
the attribute's name, PID, cardinality and validation constraints:

| Factory                     | Value                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `Attribute.makeBase`        | A string with no further constraints                                                                                     |
| `Attribute.makeSyntax`      | A primitive value (`string`, `number`, `integer`, `boolean`) with `regex`, `numericInterval`, `whitelist` or `blacklist` |
| `Attribute.makeAttrRef`     | The PID of another attribute; optional `allowedAttributes` / `allowedPlainNames`                                         |
| `Attribute.makeProfileRef`  | The PID of a profile; optional `allowedProfiles`                                                                         |
| `Attribute.makeCombination` | A JSON object made of member attributes (`allowedAttributesInCombination`)                                               |
| `Attribute.makeUnion`       | A value matching one of the member attributes (`allowedAttributesInUnion`)                                               |
| `Attribute.makeVocabulary`  | A term from an external vocabulary (`importVocabulary`, optional `SPARQLCheck`)                                          |
| `Attribute.makeRefined`     | An existing attribute with a different cardinality                                                                       |

`CardinalityType` is written as `"0..1"`, `"1..1"`, `"1..*"`, `"0..*"`, etc.
Record methods accept attribute definitions wherever they accept a PID, for
example `record.get(TitleAttribute)` or
`record.set(TitleAttribute, "FDOs in practice")`.

```ts
import { Attribute } from "@fdo-sdk/core"

const TitleAttribute = Attribute.makeSyntax({
    name: "title",
    pid: "attr/title",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const KeywordAttribute = Attribute.makeSyntax({
    name: "keyword",
    pid: "attr/keyword",
    cardinality: "0..*",
    primitiveDataType: "string",
})
```

## Profiles

A profile gives attributes readable names and declares which of them are
mandatory, optional or multi-valued. Attribute values are still stored under
their PIDs.

```ts
import {
    Attribute,
    DefaultLocalFDORecord,
    Profile,
    reference,
    skip,
} from "@fdo-sdk/core"

const TitleAttribute = Attribute.makeSyntax({
    name: "title",
    pid: "attr/title",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const CreatorAttribute = Attribute.makeProfileRef({
    name: "creator",
    pid: "attr/creator",
    cardinality: "1..1",
})

const DoiAttribute = Attribute.makeSyntax({
    name: "doi",
    pid: "attr/doi",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const publicationProfile = Profile.make({
    pid: "PROFILE/PUBLICATION",
    name: "Publication",
    attributes: [TitleAttribute, CreatorAttribute, DoiAttribute],
})

const author = DefaultLocalFDORecord.createLocal("LOCAL/person/jane-doe")
author.set("attr/name", "Jane Doe")

const publication = DefaultLocalFDORecord.createLocal("LOCAL/publication/1")
publication.addProfile(publicationProfile, {
    title: "FDOs in practice",
    creator: reference(author),
    doi: skip(),
})
```

`Profile.make()` takes a `ProfileDef`: its `pid`, `name`, `attributes` and
optionally `description`, `extends` and `denyAdditionalAttributes`.
`Profile.makeExtends(details, parents)` creates a profile whose `attributes`
also include the attributes of the given parent profiles.

`addProfile()` maps the keys of the passed object to the profile's attribute
PIDs and type-checks mandatory attributes and values at compile time. Rules
for profile values:

- A plain value is written to the mapped PID.
- `skip()` leaves a mandatory attribute out. Use with care.
- `keep()` keeps a value that is already present; applying the profile throws
  if the attribute is missing.
- `reference(record)` and `referenceBidi(inverseAttribute, record)` add a
  reference from the profile attribute instead of a plain value.
- For multi-value attributes, pass an array that may contain both plain values
  and reference markers.

`addProfile()` records the profile PID in `0.FDO/Profile` (appending to
existing profiles), readable with `getProfile()` and `hasProfile()`.
`hasProfile(profile)` also narrows the record type to the profile's mandatory
attributes.

## References

References are declared on a record. Unidirectional references need no
further processing; bidirectional references get their back-reference when
the graph is built.

```ts
import { LocalFDOGraph } from "@fdo-sdk/core"

const graph = new LocalFDOGraph()
const paper = graph.newRecord("LOCAL/publication/fdos-in-practice")
const dataset = graph.newRecord("LOCAL/data-object/reproducibility")
const author = graph.newRecord("LOCAL/person/jane-doe")

paper.addReference("attr/creator", author)
paper.addReferenceBidi("attr/doi", "attr/doi", dataset)

graph.build() // writes the back-reference on the dataset
```

`addReference()` and `addReferenceBidi()` accept a `PID`, a `LocalID`, or a
record object as the target. A record target contributes its PID when it has
one, otherwise its local ID. `getReferences()` returns the declared references
of a record.

## Graphs

`LocalFDOGraph` holds records that may or may not be published. Its records are
indexed by local ID and, when present, by PID.

```ts
import { LocalFDOGraph } from "@fdo-sdk/core"

const graph = new LocalFDOGraph()
const record = graph.newRecord("LOCAL/1") // creates and adds

graph.get("LOCAL/1") // by LocalID or PID
graph.asArray()
graph.find((candidate) => candidate.has("attr/title"))
graph.remove("LOCAL/1")
```

Use `graph.add(record)` to add a record created elsewhere. Call `build()` once
to realize bidirectional references. Publishing then assigns PIDs.

> `LocalFDOGraph` throws when `build()` is called a second time, and when
> `add()` / `newRecord()` is used with an existing local ID unless
> `{ overwrite: true }` is passed.

`PublishedFDOGraph` is the read-only counterpart for published records. It
indexes records by PID and, when they have one, by local ID:

```ts
import {
    assertIsComplete,
    DefaultFDORecord,
    PublishedFDOGraph,
} from "@fdo-sdk/core"

const completeRecord = DefaultFDORecord.create("TEST/1")
completeRecord.set("0.FDO/Type", "TEST/Type")
completeRecord.set("0.FDO/Profile", "TEST/Profile")
completeRecord.set("0.FDO/Data", "self")
assertIsComplete(completeRecord)

const published = new PublishedFDOGraph()
published.addRecord(completeRecord)
published.get("TEST/1")
published.asArray()
```

`CompleteFDORecord` requires a PID and the root attributes `0.FDO/Type`,
`0.FDO/Profile` and `0.FDO/Data`. `CompleteLocalFDORecord` additionally has a
local ID, which resolve adapters restore for mappings. Use the type guards
`isLocal()`, `isComplete()` and `isCompleteLocal()`, or the assertions
`assertIsLocal()`, `assertIsComplete()` and `assertIsCompleteLocal()` to narrow
records, and `getRecordIdentifier()` to get a record's PID or local ID.

## Publishing, resolving and graph resolution

The SDK keeps backends out of the model through three interfaces:

- `PublishAdapter` — `publishGraph(graph)` returns a `ReadOnlyFDOGraph` of
  `CompleteFDORecord`s with PIDs and references expressed as PIDs;
  `publishRecord(record)` publishes a single record and returns it complete.
- `ResolveAdapter` — `resolveRecord(pid)` returns a `CompleteFDORecord` or
  `undefined`.
- `GraphResolver` — `resolveTransitiveClosure(pid)` returns a
  `PublishedFDOGraph` containing the record and every record reachable through
  its profiles, attribute definitions and references.

A publish adapter must persist the local ID of every record it publishes so
that a matching resolve adapter can restore it. The model does not prescribe
how: it may be a record attribute, system metadata, or part of the PID.

`DefaultGraphResolver` implements `GraphResolver` over any `ResolveAdapter`
and resolves the definition graph needed to validate a record or convert its
definition records:

```ts
import { DefaultGraphResolver, type ResolveAdapter } from "@fdo-sdk/core"

declare const resolveAdapter: ResolveAdapter

const graph = await DefaultGraphResolver.resolveTransitiveClosure(
    resolveAdapter,
    "TEST/1",
)
```

An instance of `DefaultGraphResolver` can only resolve once; the static helper
above creates a fresh instance per call. The package also contains
`LocalTestingBackend`, an in-memory implementation of the publish and resolve
interfaces for tests and local experiments. `@fdo-sdk/handle.net` provides
`HandleNetResolver`. Production backends implement the same interfaces.

## Continuous mappings

A continuous mapping is a pure function of your source data. On every run:

1. Resolve the records that earlier runs published for this mapping.
2. Fill a fresh local graph from the current source data.
3. `build()` the local graph and classify it against the remote graph.
4. Publish the result.

Records are correlated across runs by their local ID, so PIDs stay stable for
records that are still part of the mapping. The result separates the work:

```ts
import type { LocalFDORecord, PID, ReadOnlyFDOGraph } from "@fdo-sdk/core"

type MappingResult = {
    mappingPID: PID
    create: ReadOnlyFDOGraph<LocalFDORecord>
    update: ReadOnlyFDOGraph<LocalFDORecord>
    delete: PID[]
}
```

A mapping is identified by its `mappingPID`, which is also the PID of the
high-level record representing the mapping.

`DefaultMappingContext` implements `MappingContext`. `fromRemoteGraph()`
loads the records an earlier run published through a `ContinuousResolveAdapter`;
`mint()` starts with an empty remote graph. `build()` returns the
`MappingResult` to pass to a `ContinuousPublishAdapter`.

```ts
import { DefaultMappingContext, LocalTestingBackend } from "@fdo-sdk/core"

const backend = new LocalTestingBackend()
const context = DefaultMappingContext.mint("TEST/example-mapping")
context.newRecord("LOCAL/1").set("attr/title", "FDOs in practice")
const result = context.build()
const published = await backend.publishContinuous(result)
```

`LocalTestingBackend` implements the publish, resolve and continuous mapping
interfaces in memory and persists the local ID of every record it publishes.
All instances share one store, so records published for one mapping are
resolvable through the backend instance of another mapping; `resetStore()`
clears it. It also maintains the high-level FDO record of each mapping and
resolves the records of a mapping through `resolveMappingRecords(mappingPID)`.

## Validation

`DefaultValidator` implements `Validator` and checks a record against the
profiles it declares and the attribute definitions in its validation graph.
Pass a `ResolveAdapter` (for example `LocalTestingBackend` or
`HandleNetResolver`) or a custom `GraphResolver`; adapters are wrapped in a
fresh `DefaultGraphResolver` for each validation. A custom `RecordConverter`
can be passed as the second constructor argument.

```ts
import {
    DefaultValidator,
    type ReadOnlyFDORecord,
    type ResolveAdapter,
} from "@fdo-sdk/core"

declare const adapter: ResolveAdapter
declare const record: ReadOnlyFDORecord

const validator = new DefaultValidator(adapter)
const diagnostics = await validator.validate(record)
```

The record must have a PID; the validator resolves its definition graph from
that PID. Each diagnostic has a `severity`, a `code`, a `message` and
optionally the affected `attribute` PID. Codes cover missing or unexpected
attributes and profiles, invalid cardinality or types, whitelist, blacklist,
regex and numeric interval constraints, profile and attribute references,
combinations, unions and vocabularies.

## Conversion

`DefaultRecordConverter` implements `RecordConverter` and converts definition
records from a resolved graph into typed definitions, and back:

- `isProfileDefRecord(record)` and `isAttributeDefRecord(record)` check
  whether a record conforms to `0.FDO/ProfileDef` or one of the attribute
  definition profiles.
- `recordToProfile(record, graph)` and `recordToAttribute(record, graph)`
  convert definition records, resolving referenced attributes through the
  graph.
- `profileToRecord(profile)` and `attributeToRecord(attribute)` convert typed
  definitions back into `CompleteFDORecord`s that conform to the matching
  definition profiles.

```ts
import {
    DefaultGraphResolver,
    DefaultRecordConverter,
    type ResolveAdapter,
} from "@fdo-sdk/core"

declare const resolveAdapter: ResolveAdapter

const converter = new DefaultRecordConverter()
const graph = await DefaultGraphResolver.resolveTransitiveClosure(
    resolveAdapter,
    "TEST/profile/1",
)
const record = graph.get("TEST/profile/1")
if (record !== undefined && converter.isProfileDefRecord(record)) {
    const profile = converter.recordToProfile(record, graph)
    const profileRecord = converter.profileToRecord(profile)
    console.log(profileRecord.PID)
}
```

## Core FDO type system

The FDO root profile and standard attributes live in the package's
`type-system` module and are exported from the main entry point:

- Root attributes: `TypeAttribute` (`0.FDO/Type`), `ProfileAttribute`
  (`0.FDO/Profile`), `DataAttribute` (`0.FDO/Data`), `MetadataAttribute`,
  `DataAsSelfAttribute`, `DataAsAttrRef`, ...
- Profiles: `RootProfile`, `ProfileDefProfile`, `AttributeDefProfile`,
  `AttributeDefSyntaxProfile`, `AttributeDefProfileRefProfile`,
  `AttributeDefAttrRefProfile`, `AttributeDefCombProfile`,
  `AttributeDefUnionProfile`, `AttributeDefVocabularyRefProfile`,
  `VocabularyDefProfile`
- Grouped maps: `CoreAttributes`, `CoreProfiles`

## Main API

| Export                                       | Purpose                                                   |
| -------------------------------------------- | --------------------------------------------------------- |
| `LocalFDOGraph`                              | Mutable graph of local records                            |
| `PublishedFDOGraph`                          | Read-only graph of published records                      |
| `DefaultLocalFDORecord`                      | Record with a local ID                                    |
| `DefaultFDORecord`                           | Base record, optionally with a PID                        |
| `Attribute`                                  | Factories for attribute definitions                       |
| `Profile`                                    | Factories for profile definitions                         |
| `keep`, `skip`, `reference`, `referenceBidi` | Markers and references for `addProfile()`                 |
| `DefaultGraphResolver`                       | Resolves the transitive closure of a record's definitions |
| `DefaultRecordConverter`                     | Converts definition records to typed definitions and back |
| `DefaultMappingContext`                      | Builds the create/update/delete diff of a mapping         |
| `LocalTestingBackend`                        | In-memory publish, resolve and mapping backend for tests  |
| `DefaultValidator`                           | Validates records against profiles and attribute defs     |
| `FDORecord`, `FDOGraph`, `ProfileDef`, ...   | Interfaces for custom implementations                     |
| `LocalID`, `PID`, `AttributeType`, ...       | Core types                                                |

The `@fdo-sdk/docs` package builds the full API reference:
`pnpm --filter @fdo-sdk/docs build`, then
`pnpm --filter @fdo-sdk/docs serve` to browse it locally.
