# @fdo-sdk/validator

Checks `FDORecord`s against FDO profiles and attribute definitions. Profiles
and attributes are not registered with the validator: validation resolves a
validation graph for the record's PID and converts the definition records in
that graph with `DefaultRecordConverter` from `@fdo-sdk/primitives`. A record
therefore needs a PID that can be resolved.

```bash
pnpm add @fdo-sdk/validator
```

## Usage

```ts
import { HandleNetResolver } from "@fdo-sdk/handle.net"
import { DefaultValidator } from "@fdo-sdk/validator"

const resolver = new HandleNetResolver()
const validator = new DefaultValidator(resolver)

const record = await resolver.resolveRecord("21.11155/SDK")
if (record !== undefined) {
    const problems = await validator.validate(record)
    if (problems.length === 0) {
        console.log("record is valid")
    } else {
        for (const problem of problems) {
            console.log(
                `${problem.severity}: ${problem.code} - ${problem.message}`,
            )
        }
    }
}
```

`DefaultValidator` resolves the validation graph through a `ResolveAdapter`
(`@fdo-sdk/handle.net`'s `HandleNetResolver` by default):

- `new DefaultValidator()` uses a `HandleNetResolver`.
- `new DefaultValidator(resolveAdapter)` accepts any `ResolveAdapter`, for
  example `LocalTestingBackend` from `@fdo-sdk/mapping`. Every call wraps the
  adapter in a fresh `DefaultGraphResolver`, so the validator can be reused.
- `new DefaultValidator(graphResolver)` accepts a custom `GraphResolver`
  instead. It is used as given and manages its own lifecycle;
  `DefaultGraphResolver` instances can only resolve once.

An optional second constructor argument accepts a `RecordConverter` from
`@fdo-sdk/primitives` (default `DefaultRecordConverter`).

`validate(record)` is asynchronous. It uses the record's PID to resolve its
validation graph, so it throws when the record has no PID or when the graph
cannot be resolved. The result is a list of `ValidationDiagnostic`s; an empty
list means the record conforms to every profile it declares and all present
attributes are valid.

Each diagnostic has:

- `severity` — a `ValidationSeverity` (`error` or `warning` for the current checks)
- `code` — a `ValidationCode` identifying the failed constraint
- `message` — a human-readable description
- `attribute` — the PID of the attribute the problem belongs to, if any

## The validation graph

A record can only be validated together with the records that define it.
`DefaultGraphResolver` (from `@fdo-sdk/primitives`) resolves the transitive
closure needed for this:

- the record itself;
- its declared profiles from `0.FDO/Profile` and the profiles they extend via
  `0.FDO/ExtendsProfile`;
- the attributes those profiles require (`0.FDO/Attribute`, including refined
  cardinalities);
- the attribute definition records for those attributes and for all
  attributes present on the record;
- the records referenced by attribute definitions (e.g. members of unions,
  combinations, profile references and attribute references).

Each PID is fetched at most once, so repeated references are handled safely.
If the graph cannot be resolved, validation rejects instead of returning
diagnostics.

## What is checked

### Profiles

- A record without a `0.FDO/Profile` declaration produces a `missing-profile`
  error.
- A declared profile that is missing from the resolved graph, or whose record
  does not conform to `0.FDO/ProfileDef`, produces an `unknown-profile` warning.
- Required attributes of each profile (cardinality minimum of at least one) are
  checked; a missing required attribute is a `missing-required-attribute`
  error.
- When a profile sets `denyAdditionalAttributes`, attributes not declared by the
  profile are reported as `unexpected-attribute` errors. The root attributes
  `0.FDO/Type`, `0.FDO/Profile` and `0.FDO/Data` are always allowed.

### Attributes

Every attribute present on the record is validated against its definition,
including attributes that no declared profile requires. The definition comes
from the declared profiles first, then from the attribute's definition record
in the validation graph. If no definition can be found, an `unknown-attribute`
warning is reported.

Checks depend on the attribute definition type:

- **base** — the value must be a string.
- **syntax** — the value must match `primitiveDataType` (`string`, `number`,
  `integer`, `boolean`) and honor `whitelist`, `blacklist`, `regex` and
  `numericInterval`. For strings, `numericInterval` applies to the string
  length; for numbers, to the value.
- **profileRef** — the value must be a string; `allowedProfiles` is checked
  when set.
- **attrRef** — the value must be a string; `allowedAttributes` is checked when
  set and the referenced attribute must be present on the same record.
- **combination** — the value must be a JSON object whose keys are member
  attributes (matched by PID or name), whose required members are present,
  and whose member values are valid. Combinations without declared members
  accept any object.
- **union** — the value must match at least one member attribute.
- **vocabulary** — the value must be a string; vocabulary membership is not
  resolved.

Cardinality is checked for array values: single-value attributes cannot hold
more than one value and multi-value attributes enforce their minimum count.
Constraint violations are reported with severity `error`; missing definitions
are reported as warnings.

`ValidationCode`, `ValidationDiagnostic`, `ValidationSeverity` and
`parseNumericInterval()` are exported from `@fdo-sdk/validator`.
