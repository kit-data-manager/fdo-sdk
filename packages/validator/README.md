# @fdo-sdk/validator

Checks `FDORecord`s against FDO profiles and attribute constraints. Profiles and
attributes are registered once; validation then resolves the profiles from the
record's `0.FDO/Profile` attribute.

```bash
pnpm add @fdo-sdk/validator
```

## Usage

```ts
import { Attribute, DefaultFDORecord, Profile } from "@fdo-sdk/primitives"
import { DefaultValidator } from "@fdo-sdk/validator"

const owner = Attribute.makeSyntax({
    name: "owner",
    pid: "0.DEMO/OWNER",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const demoProfile = Profile.make({
    pid: "0.DEMO/Profile",
    name: "Demo profile",
    attributes: [owner],
})

const validator = new DefaultValidator().registerProfile(demoProfile)

const record = new DefaultFDORecord()
record.addProfile(demoProfile, { owner: "Alice" })

validator.validateRecord(record) // []
```

An empty result means the record conforms to all profiles it declares and all
present attributes are valid.

### Registering definitions

- `registerProfile(profile)` registers the profile under its PID and also
  registers every attribute it declares.
- `registerAttribute(attribute)` registers a single attribute definition, for
  attributes that are present on records but not declared by any registered
  profile.
- `addProfiles(profiles)` and `addAttributes(attributes)` register several
  definitions at once. Each accepts an array or a record of definitions, so
  imported namespaces can be passed directly:

```ts
validator
    .addProfiles([demoProfile, otherProfile])
    .addAttributes({ owner, team })
```

All registration methods return the validator, so calls can be chained.

### Validating

- `validateRecord(record)` reads the profile PIDs from `0.FDO/Profile`, checks
  conformance to each registered profile, and then validates every attribute
  present on the record against its registered definition.
- `validateAttributes(record)` validates only the attributes present on the
  record, without profile requirements. Use it to check values and constraints
  of attributes that no profile requires, or records that do not declare
  profiles yet.

Things that cannot be checked are reported as warnings:

- `missing-profile` — the record has no `0.FDO/Profile` value.
- `unknown-profile` — a declared profile PID has not been registered.
- `unknown-attribute` — an attribute on the record has not been registered.

## What is checked

- Required attributes (`N..*` cardinality) are present.
- Extra attributes are flagged when the profile sets `denyAdditionalAttributes`.
  The root attributes `0.FDO/Type`, `0.FDO/Profile` and `0.FDO/Data` are always
  allowed.
- Cardinality: single-value attributes hold at most one value, multi-value
  attributes honor their minimum.
- Value type per `primitiveDataType` (`string`, `number`, `integer`, `boolean`).
- Syntax constraints: `whitelist`, `blacklist`, `regex`, `numericInterval`
  (interval applies to a string value's length or to a numeric value).
- `profileRef`: referenced profile is allowed (`allowedProfiles`).
- `attrRef`: referenced attribute is allowed (`allowedAttributes`) and present
  on the record.
- `union`: the value matches at least one member.
- `combination`: the value is a JSON object whose keys are member attributes
  (matched by PID or name) and whose member values are valid.
- `vocabulary`: the value is a string (membership is not resolvable without the
  vocabulary).

Constraint violations are reported with severity `error`. An `attrRef` that
points to an attribute which does not exist on the record is reported as a
`warning`.
