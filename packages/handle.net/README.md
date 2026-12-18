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
be used anywhere a resolve adapter is expected, including
`@fdo-sdk/validator` and `DefaultGraphResolver`.

## Behavior

- The handle itself becomes the record's `PID`.
- Every handle value whose type is an attribute PID (a handle value type
  containing `/`) becomes an attribute of the record. Repeated attribute PIDs
  are collected into an array. Handle system values (`HS_ADMIN`, `HS_PUBKEY`,
  `HS_ALIAS`, ...) have no `/` in their type and are skipped.
- String values that contain valid JSON are stored as the parsed value.
- The legacy `21.11101` FDO namespace is translated to the `0.FDO` namespace
  used by the SDK. The rewrite applies to attribute PIDs, the handle PID and
  string values that look like PIDs (e.g. references):

    | Handle value type        | Record attribute      |
    | ------------------------ | --------------------- |
    | `21.11101/Type`          | `0.FDO/Type`          |
    | `21.11101/Profile`       | `0.FDO/Profile`       |
    | `21.11101/Data`          | `0.FDO/Data`          |
    | `21.11101/DataAsSelf`    | `0.FDO/DataAsSelf`    |
    | `21.11101/DataAsAttrRef` | `0.FDO/DataAsAttrRef` |
    | `21.11101/Metadata`      | `0.FDO/Metadata`      |

    Community attributes such as `21.11155/AttributeDefHasName` are kept
    unchanged. Handles that already use the `0.FDO` namespace are also kept
    unchanged.

    The reverse rewrite is applied to requested PIDs: resolving a `0.FDO/...`
    PID currently queries the handle API under the legacy `21.11101/...`
    prefix and rewrites the response back to `0.FDO/...`.

- If the handle does not exist (HTTP 404 or response code `100`),
  `resolveRecord` returns `undefined`.
- If the handle exists but does not carry the mandatory FDO attributes
  (`0.FDO/Type`, `0.FDO/Profile`, `0.FDO/Data`), or the handle API fails or
  answers unexpectedly, `resolveRecord` throws.
- Resolved records and misses are cached per resolver instance.

## Options

```ts
import { HandleNetResolver } from "@fdo-sdk/handle.net"

const resolver = new HandleNetResolver({
    // Use another handle API, e.g. a proxy or a local test server.
    baseUrl: "http://localhost:8000/api/handles",
    // Provide a fetch implementation if the runtime has no global fetch.
    fetch: myFetch,
})
```

`baseUrl` defaults to `https://hdl.handle.net/api/handles`; trailing slashes
are removed. `fetch` defaults to the global `fetch` and receives the request
URL and an init with a JSON accept header. Any function that returns
`{ ok, status, json() }` can be used. The `HandleNetFetch`,
`HandleNetFetchInit`, `HandleNetFetchResponse` and `HandleNetResolverOptions`
types are exported from the package.
