import type {
    FDORecord,
    IdentifiableFDORecord,
    LocalFDORecord,
    CompleteFDORecord,
    CompleteLocalFDORecord,
} from "./interfaces/index.js"
import type { LocalID, PID } from "./types.js"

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
