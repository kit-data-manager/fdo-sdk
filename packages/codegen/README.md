# @fdo-sdk/codegen

Generates TypeScript or JavaScript source code for the attribute and profile
definitions contained in an FDO graph. Records are converted into typed
definitions with `DefaultRecordConverter` from `@fdo-sdk/primitives` and
emitted as `Attribute` and `Profile` definitions, grouped into `ATTRIBUTES`
and `PROFILES` maps.

```ts
import { DefaultCodeGenerator } from "@fdo-sdk/codegen"

const code = new DefaultCodeGenerator().graphToCode(graph)
```
