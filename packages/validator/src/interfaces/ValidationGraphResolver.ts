import { type PID, PublishedFDOGraph } from "@fdo-sdk/primitives"

/**
 * Resolves the entire record graph necessary to validate an FDO
 */
export interface ValidationGraphResolver {
    /**
     * Resolve all records necessary to validate a record with the given PDI
     * @param pid The record whose validation graph will be fetched
     * @returns Graph of all records required for validation including the record with the given pid
     */
    resolveValidationGraph(pid: PID): Promise<PublishedFDOGraph>
}
