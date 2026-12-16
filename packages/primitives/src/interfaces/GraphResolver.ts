import { type PID, PublishedFDOGraph } from "../index.js"

/**
 * Standard methods for resolving graphs of FDO records
 */
export interface GraphResolver {
    /**
     * Resolve the transitive closure starting at the record with the given PID.
     * The transitive closure contains all records that are reachable by following
     * all references in the given record and its referenced records, and so on.
     * Necessary for successfully validating records.
     * @param pid PID of the record whose transitive closure will be fetched
     * @returns Graph of the transitive hull of outgoing references of this record
     */
    resolveTransitiveClosure(pid: PID): Promise<PublishedFDOGraph>
}
