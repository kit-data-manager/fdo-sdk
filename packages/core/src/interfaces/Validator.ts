import type { GraphResolver } from "./GraphResolver.js"
import type { ReadOnlyFDORecord } from "./FDORecord.js"
import type { ValidationDiagnostic } from "../types.js"

/**
 * Validates FDO records against profiles and attribute definitions that are
 * resolved through a validation graph instead of being registered upfront.
 *
 * The validator resolves the validation graph for the record's PID through a
 * {@link GraphResolver}; the graph contains the record itself, its
 * declared profiles (0.FDO/Profile) and every attribute definition that is
 * needed to validate it. A record cannot be validated when no graph can be
 * resolved for it, so {@link validate} rejects instead of returning
 * diagnostics in that case.
 */
export interface Validator {
    /**
     * Validate a record. The record is checked against every profile it
     * declares in `0.FDO/Profile`, and every attribute present on the record
     * is checked against its definition from the validation graph (including
     * attributes that no profile declares).
     *
     * Records without a profile declaration produce a `missing-profile`
     * error. Declared profiles and present attributes without a resolvable
     * definition are reported as `unknown-profile` and `unknown-attribute`
     * warnings, because they cannot be validated.
     *
     * @param record The record to validate. Its PID is used to resolve the
     * validation graph, so it is required.
     * @throws When the record has no PID, or the validation graph cannot be
     * resolved for its PID.
     * @returns A list of {@link ValidationDiagnostic}s; empty when the record
     * is valid.
     */
    validate(record: ReadOnlyFDORecord): Promise<ValidationDiagnostic[]>
}
