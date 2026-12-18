# @fdo-sdk/simple-types

This package is private and not published. It exists only for testing and for
the current playground examples.

It provides a small, practical set of attributes and profiles used by the
examples in this repository. They are not an exhaustive FDO standard: they are
meant to make examples readable and to show how profiles and attributes fit
together.

## Usage

```ts
import { LocalFDOGraph, reference } from "@fdo-sdk/core"
import { SIMPLE_ATTRIBUTES, SIMPLE_PROFILES } from "@fdo-sdk/simple-types"

const graph = new LocalFDOGraph()

const software = graph.newRecord("LOCAL/software/climate-tools")
software.addProfile(SIMPLE_PROFILES.SOFTWARE, {
    softwareRepositoryType: "git",
    softwareLocation: "https://github.com/example/climate-tools",
    softwareLicense: "MIT",
})

const data = graph.newRecord("LOCAL/data-object/measurements")
data.addProfile(SIMPLE_PROFILES.DATA_OBJECT, {
    dataObjectLocation: "https://example.org/data/measurements.nc",
    dataObjectLicense: "CC-BY-4.0",
    mimeType: "application/netcdf",
    createdWithSoftware: reference(software),
})

data.get(SIMPLE_ATTRIBUTES.MIME_TYPE) // "application/netcdf"
```

Applying a profile writes every attribute under its PID and records the
profile PID at `0.FDO/Profile`, readable via `record.getProfile()`.
`SIMPLE_ATTRIBUTES` entries are attribute definitions and can be used
anywhere a PID or `AttributeDef` is expected, e.g.
`record.get(SIMPLE_ATTRIBUTES.DOI)`.

## Profiles

| Profile                       | Mandatory attributes                                            | Optional attributes               |
| ----------------------------- | --------------------------------------------------------------- | --------------------------------- |
| `SIMPLE_PROFILES.CORE`        | `owner`, `helmholtzResearchField`                               | —                                 |
| `SIMPLE_PROFILES.SOFTWARE`    | `softwareRepositoryType`, `softwareLocation`, `softwareLicense` | `readmeLocation`                  |
| `SIMPLE_PROFILES.DATA_OBJECT` | `dataObjectLocation`, `dataObjectLicense`, `mimeType`           | `isPartOf`, `createdWithSoftware` |
| `SIMPLE_PROFILES.PUBLICATION` | `doi`, `publicationTitle`, `publicationCreator`                 | `hasPart`                         |

Attributes that point at other FDO records (`isPartOf`, `hasPart`,
`createdWithSoftware`) are declared as profile references, so they accept a
profile PID or a `reference()` marker — `reference(software)` above adds a
reference from the `createdWithSoftware` attribute to the software record.
The `PROFILE` attribute is restricted to the four simple profiles.

## Attributes

| Constant                                     | PID                                 | Cardinality |
| -------------------------------------------- | ----------------------------------- | ----------- |
| `SIMPLE_ATTRIBUTES.OWNER`                    | `0.SIMPLE/OWNER`                    | `1..1`      |
| `SIMPLE_ATTRIBUTES.HELMHOLTZ_RESEARCH_FIELD` | `0.SIMPLE/HELMHOLTZ_RESEARCH_FIELD` | `1..1`      |
| `SIMPLE_ATTRIBUTES.PROFILE`                  | `0.SIMPLE/PROFILE`                  | `0..1`      |
| `SIMPLE_ATTRIBUTES.SOFTWARE_REPOSITORY_TYPE` | `0.SIMPLE/SOFTWARE_REPOSITORY_TYPE` | `1..1`      |
| `SIMPLE_ATTRIBUTES.SOFTWARE_LOCATION`        | `0.SIMPLE/SOFTWARE_LOCATION`        | `1..1`      |
| `SIMPLE_ATTRIBUTES.SOFTWARE_LICENSE`         | `0.SIMPLE/SOFTWARE_LICENSE`         | `1..1`      |
| `SIMPLE_ATTRIBUTES.README_LOCATION`          | `0.SIMPLE/README_LOCATION`          | `0..1`      |
| `SIMPLE_ATTRIBUTES.DATA_OBJECT_LOCATION`     | `0.SIMPLE/DATA_OBJECT_LOCATION`     | `1..1`      |
| `SIMPLE_ATTRIBUTES.DATA_OBJECT_LICENSE`      | `0.SIMPLE/DATA_OBJECT_LICENSE`      | `1..1`      |
| `SIMPLE_ATTRIBUTES.MIME_TYPE`                | `0.SIMPLE/MIME_TYPE`                | `1..1`      |
| `SIMPLE_ATTRIBUTES.DOI`                      | `0.SIMPLE/DOI`                      | `1..1`      |
| `SIMPLE_ATTRIBUTES.PUBLICATION_TITLE`        | `0.SIMPLE/PUBLICATION_TITLE`        | `1..1`      |
| `SIMPLE_ATTRIBUTES.PUBLICATION_CREATOR`      | `0.SIMPLE/PUBLICATION_CREATOR`      | `1..*`      |
| `SIMPLE_ATTRIBUTES.VERSION`                  | `0.SIMPLE/VERSION`                  | `0..1`      |
| `SIMPLE_ATTRIBUTES.PUBLICATION_DATE`         | `0.SIMPLE/PUBLICATION_DATE`         | `0..1`      |
| `SIMPLE_ATTRIBUTES.CREATION_DATE`            | `0.SIMPLE/CREATION_DATE`            | `0..1`      |
| `SIMPLE_ATTRIBUTES.IS_PART_OF`               | `0.SIMPLE/IS_PART_OF`               | `0..*`      |
| `SIMPLE_ATTRIBUTES.HAS_PART`                 | `0.SIMPLE/HAS_PART`                 | `0..1`      |
| `SIMPLE_ATTRIBUTES.CREATED_WITH_SOFTWARE`    | `0.SIMPLE/CREATED_WITH_SOFTWARE`    | `0..*`      |
| `SIMPLE_ATTRIBUTES.LOCAL_ID`                 | `0.SIMPLE/LOCAL_ID`                 | `0..1`      |

## Writing your own types

For real data, define your own attributes with `Attribute.makeSyntax` (or the
other factories) and combine them with `Profile.make`. The simple types are a
model for how to do that, not a fixed vocabulary.

```ts
import { Attribute, Profile } from "@fdo-sdk/core"

const TitleAttribute = Attribute.makeSyntax({
    name: "title",
    pid: "0.MYAPP/TITLE",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const PublicationProfile = Profile.make({
    pid: "0.MYAPP/PUBLICATION",
    name: "My Publication Profile",
    attributes: [TitleAttribute],
})

record.addProfile(PublicationProfile, { title: "FDOs in practice" })
```
