import type { CompleteFDORecord, ReadOnlyFDORecord } from "./FDORecord.js"
import type { ReadOnlyFDOGraph } from "./FDOGraph.js"
import type { DefaultProfileDef } from "./ProfileDef.js"
import type { AnyAttributeDef } from "./AttributeDef.js"

/**
 * Converts FDO records into typed profile and attribute definitions and back.
 */
export interface RecordConverter {
    /**
     * Check whether the given record is a profile definition, i.e. conforms
     * to the 0.FDO/ProfileDef profile.
     */
    isProfileDefRecord(record: ReadOnlyFDORecord): boolean

    /**
     * Check whether the given record is an attribute definition, i.e. conforms
     * to the 0.FDO/AttributeDef profile or one of its sub-profiles.
     */
    isAttributeDefRecord(record: ReadOnlyFDORecord): boolean

    /**
     * Convert a profile definition record into a typed profile. The
     * attributes referenced by the record are resolved through the given
     * graph and converted recursively, so the resulting profile contains full
     * attribute definitions (including union and combination members).
     *
     * @param record The profile definition record to convert. Must conform to
     * the 0.FDO/ProfileDef profile.
     * @param graph The resolved validation graph used to look up referenced
     * attribute definition records.
     * @throws When the record is not a profile definition, has no PID, or a
     * referenced attribute cannot be converted.
     */
    recordToProfile(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
    ): DefaultProfileDef

    /**
     * Convert an attribute definition record into a typed attribute. Members
     * of unions and inline combinations are resolved through the given graph
     * and converted recursively.
     *
     * @param record The attribute definition record to convert. Must conform
     * to the 0.FDO/AttributeDef profile or one of its sub-profiles.
     * @param graph The resolved validation graph used to look up referenced
     * attribute definition records.
     * @throws When the record is not an attribute definition, has no PID, is
     * missing a required value (e.g. a name), or a referenced member cannot be
     * converted.
     */
    recordToAttribute(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
    ): AnyAttributeDef

    /**
     * Convert a typed attribute definition into an FDO record that conforms
     * to the matching attribute definition profile. Members referenced by the
     * attribute (e.g. members of a union) are stored as PID references.
     */
    attributeToRecord(attribute: AnyAttributeDef): CompleteFDORecord

    /**
     * Convert a typed profile into an FDO record that conforms to the
     * 0.FDO/ProfileDef profile. The attributes of the profile are stored as
     * PID references.
     */
    profileToRecord(profile: DefaultProfileDef): CompleteFDORecord
}
