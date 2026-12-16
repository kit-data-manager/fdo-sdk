import type { FDOGraph, AttributeDef, ProfileDef } from "@fdo-sdk/primitives"

export interface FDO_SDK_CodeGenerator {
    /**
     * Convert a graph of FDO records to code, where only attribute and profile
     * definitions are considered and turned into {@link AttributeDef} and
     * {@link ProfileDef}. Includes all necessary imports and can directly
     * be written to a typescript or javascript file
     * @param graph
     */
    graphToCode(graph: FDOGraph): string
}
