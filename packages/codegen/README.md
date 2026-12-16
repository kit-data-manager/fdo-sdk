# @fdo-sdk/codegen

Generates TypeScript or JavaScript source code for the attribute and profile
definitions contained in an FDO graph. Records are converted with
`@fdo-sdk/conversion` and emitted as `Attribute` and `Profile` definitions
from `@fdo-sdk/primitives`, grouped into `ATTRIBUTES` and `PROFILES` maps.

```ts
import { DefaultCodeGenerator } from "@fdo-sdk/codegen"

const code = new DefaultCodeGenerator().graphToCode(graph)
```
