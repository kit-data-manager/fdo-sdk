export * from "./interfaces/index.js"
export * from "./impl/index.js"

import type { ReadOnlyFDOGraph } from "@fdo-sdk/primitives"
import { DefaultCodeGenerator } from "./impl/index.js"

export { DefaultCodeGenerator as CodeGenerator } from "./impl/index.js"

export function generate(graph: ReadOnlyFDOGraph): string {
    return new DefaultCodeGenerator().graphToCode(graph)
}
