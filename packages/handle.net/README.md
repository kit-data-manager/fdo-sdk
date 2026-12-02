# @fdo-sdk/handle.net

A `ResolveAdapter` that resolves FDO Records from
[handle.net](https://handle.net). It reads the handle API
(`https://hdl.handle.net/api/handles`), turns every handle value with an
attribute PID into a record attribute, and returns a complete
`CompleteFDORecord`.

```bash
pnpm add @fdo-sdk/handle.net
```

## Usage

```ts
import { HandleNetResolver } from "@fdo-sdk/handle.net"

const resolver = new HandleNetResolver()

const record = await resolver.resolveRecord("21.11155/SDK")
if (record === undefined) {
    // No handle with that PID exists.
} else {
    console.log(record.PID) // 21.11155/SDK
    console.log(record.get("0.FDO/Type"))
}
```

The resolver implements `ResolveAdapter` from `@fdo-sdk/primitives`, so it can
be used anywhere a resolve adapter is expected.

## Behavior

- The handle itself becomes the record's `PID`.
- Every handle value whose type is an attribute PID becomes an attribute of the
  record. Repeated attribute PIDs are collected into an array.
- Handle system values (`HS_ADMIN`, `HS_PUBKEY`, `HS_ALIAS`, ...) are skipped.
- The FDO attributes of the legacy `21.11101` namespace are translated to the
  `0.FDO` namespace used by the SDK:

    | Handle value type        | Record attribute      |
    | ------------------------ | --------------------- |
    | `21.11101/Type`          | `0.FDO/Type`          |
    | `21.11101/Profile`       | `0.FDO/Profile`       |
    | `21.11101/Data`          | `0.FDO/Data`          |
    | `21.11101/DataAsSelf`    | `0.FDO/DataAsSelf`    |
    | `21.11101/DataAsAttrRef` | `0.FDO/DataAsAttrRef` |
    | `21.11101/Metadata`      | `0.FDO/Metadata`      |

    Community attributes such as `21.11155/AttributeDefHasName` are kept
    unchanged.

- If the handle does not exist, `resolveRecord` returns `undefined`.
- If the handle exists but does not carry the mandatory FDO attributes, or the
  handle API fails or answers unexpectedly, `resolveRecord` throws.

## Options

```ts
const resolver = new HandleNetResolver({
    // Use another handle API, e.g. a proxy or a local test server.
    baseUrl: "http://localhost:8000/api/handles",
    // Provide a fetch implementation if the runtime has no global fetch.
    fetch: myFetch,
    // Rewrite attribute PIDs while building the record. Supplying a map
    // replaces the default legacy-namespace translation; pass {} to keep all
    // handle value types exactly as they are.
    attributeAliases: {},
})
```

`fetch` receives the request URL and an optional init with a JSON accept
header. Any function that returns `{ ok, status, json() }` can be used.
