import type {
    FDORecord,
    IdentifiableFDORecord,
    LocalFDORecord,
    CompleteFDORecord,
    CompleteLocalFDORecord,
} from "./interfaces/index.js"
import type { LocalID, NumericInterval, PID } from "./types.js"

export function toArray<T>(val: T | T[]): T[] {
    if (Array.isArray(val)) {
        return val
    } else {
        return [val]
    }
}

export function isLocal(record: FDORecord): record is LocalFDORecord {
    return "localID" in record
}

export function isComplete(record: FDORecord): record is CompleteFDORecord {
    return (
        record.PID !== undefined &&
        record.getType() !== undefined &&
        record.getData() !== undefined &&
        record.getProfile() !== undefined
    )
}

export function isCompleteLocal(
    record: FDORecord,
): record is CompleteLocalFDORecord {
    return isLocal(record) && isComplete(record)
}

export function assertIsLocal(
    record: FDORecord,
): asserts record is LocalFDORecord {
    if (!isLocal(record))
        throw new Error(
            "assertIsLocal failed, the passed record is not a local record",
            { cause: record },
        )
}

export function assertIsComplete(
    record: FDORecord,
): asserts record is CompleteFDORecord {
    if (!isComplete(record))
        throw new Error(
            "assertIsComplete failed, the passed record is not a complete record",
            { cause: record },
        )
}

export function assertIsCompleteLocal(
    record: FDORecord,
): asserts record is CompleteLocalFDORecord {
    if (!isCompleteLocal(record))
        throw new Error(
            "assertIsCompleteLocal failed, the passed record is not a local or not a complete record",
            { cause: record },
        )
}

export function getRecordIdentifier(
    record: IdentifiableFDORecord,
): PID | LocalID {
    return (
        record.PID ??
        (isLocal(record)
            ? record.localID
            : (() => {
                  throw new Error(
                      "Called getRecordIdentifier on a record that has no identifier (no PID, no localID)",
                      { cause: record },
                  )
              })())
    )
}

/**
 * Parse a numeric interval constraint in the form `[a, b]`, `(a, b)`, `[a, b)`
 * or `(a, b]`. Returns `undefined` for strings that do not match the format.
 * @param interval The interval constraint as written on an attribute.
 */
export function parseNumericInterval(
    interval: string,
): NumericInterval | undefined {
    const match =
        /^([\[(])\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*([0-9]+(?:\.[0-9]+)?)\s*([\])])$/.exec(
            interval,
        )
    if (match === null) return undefined
    const open = match[1]!
    const minRaw = match[2]!
    const maxRaw = match[3]!
    const close = match[4]!
    return {
        min: Number(minRaw),
        max: Number(maxRaw),
        minInclusive: open === "[",
        maxInclusive: close === "]",
    }
}
