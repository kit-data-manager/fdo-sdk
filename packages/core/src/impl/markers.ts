import {
    KEEP_MARKER_SYMBOL,
    type KeepMarker,
    type LocalID,
    type PID,
    REFERENCE_MARKER_SYMBOL,
    type ReferenceMarker,
    SKIP_MARKER_SYMBOL,
    type SkipMarker,
} from "../types.js"
import type {
    DefaultAttributeDef,
    IdentifiableFDORecord,
} from "../interfaces/index.js"
import { getRecordIdentifier } from "../utils.js"

/**
 * To be used in {@link FDORecord.addProfile}. Marks a mandatory attribute as skipped, meaning it won't be added to the record.
 *
 * Use this marker to skip specifying mandatory profile attributes. This is dangerous! Prefer {@link keep} instead, if possible.
 */
export function skip(): SkipMarker {
    return { mark: SKIP_MARKER_SYMBOL }
}

/**
 * To be used in {@link FDORecord.addProfile}. Marks a mandatory attribute as kept, assuming that this attribute is already present in the record.
 *
 * ⚠️ If the attribute is not present yet in the record, {@link FDORecord.addProfile} will throw.
 *
 * @throws when the attribute is not present in the record yet
 */
export function keep(): KeepMarker {
    return { mark: KEEP_MARKER_SYMBOL }
}

/**
 * To be used in {@link FDORecord.addProfile}. Adds a reference from this record to another record.
 * @param targetRecord The referenced record, or the {@link PID} or local identifier of the referenced record
 */
export function reference(
    targetRecord: LocalID | PID | IdentifiableFDORecord,
): ReferenceMarker {
    return {
        mark: REFERENCE_MARKER_SYMBOL,
        ref: {
            direction: "uni",
            toRecord:
                typeof targetRecord === "object"
                    ? getRecordIdentifier(targetRecord)
                    : targetRecord,
        },
    }
}

/**
 * To be used in {@link FDORecord.addProfile}. Adds a reference from this record to another record and back.
 * @param inverseAttribute The {@link PID} or {@link Attribute} instance of the attribute on the referenced record that will link bank to this record
 * @param targetRecord The referenced record, or the {@link PID} or local identifier of the referenced record
 */
export function referenceBidi(
    inverseAttribute: PID | DefaultAttributeDef,
    targetRecord: LocalID | PID | IdentifiableFDORecord,
): ReferenceMarker {
    return {
        mark: REFERENCE_MARKER_SYMBOL,
        ref: {
            direction: "bidi",
            inverseAttribute:
                typeof inverseAttribute === "string"
                    ? inverseAttribute
                    : inverseAttribute.pid,
            toRecord:
                typeof targetRecord === "object"
                    ? getRecordIdentifier(targetRecord)
                    : targetRecord,
        },
    }
}

/**
 * @internal
 */
export function isKeep(input: unknown): input is KeepMarker {
    return (
        input !== null &&
        typeof input === "object" &&
        "mark" in input &&
        input.mark === KEEP_MARKER_SYMBOL
    )
}

/**
 * @internal
 */
export function isSkip(input: unknown): input is SkipMarker {
    return (
        input !== null &&
        typeof input === "object" &&
        "mark" in input &&
        input.mark === SKIP_MARKER_SYMBOL
    )
}

/**
 * @internal
 */
export function isReference(input: unknown): input is ReferenceMarker {
    return (
        input !== null &&
        typeof input === "object" &&
        "mark" in input &&
        input.mark === REFERENCE_MARKER_SYMBOL
    )
}
