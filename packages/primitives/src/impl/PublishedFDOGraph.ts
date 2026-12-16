import type {
    AttributeType,
    CompleteFDORecord,
    ReadOnlyFDOGraph,
} from "../interfaces/index.js"
import type { LocalID, PID } from "../types.js"

/**
 * A graph of published (and therefore complete) FDO records. The records are identified by their
 * {@link PID}. In contrast to the {@link LocalFDOGraph}, the records of a
 * published graph do not need a local ID: a published record is globally
 * identified by its PID.
 */
export class PublishedFDOGraph<
    RecordType extends CompleteFDORecord = CompleteFDORecord,
> implements ReadOnlyFDOGraph<RecordType> {
    private readonly records = new Map<PID, RecordType>()
    private readonly recordsByLocalID = new Map<LocalID, RecordType>()

    addRecord(record: RecordType): void {
        this.records.set(record.PID, record)

        const localID = (record as { localID?: LocalID }).localID
        if (localID !== undefined) {
            this.recordsByLocalID.set(localID, record)
        }
    }

    asArray(): RecordType[] {
        return [...this.records.values()]
    }

    get(id: PID | LocalID): RecordType | undefined {
        return (
            this.records.get(id as PID) ??
            this.recordsByLocalID.get(id as LocalID)
        )
    }

    find(predicate: (r: RecordType) => boolean): RecordType | undefined {
        return this.asArray().find(predicate)
    }

    toJSON(): Record<string, Record<string, AttributeType>>[] {
        const entries = this.asArray().map((record) => [
            this.labelOf(record),
            record.toJSON(),
        ])
        return Object.fromEntries(entries)
    }

    toString(): string {
        return this.asArray()
            .map((record) => record.toString())
            .join("\n")
    }

    private labelOf(record: RecordType): string {
        const localID = (record as { localID?: LocalID }).localID
        return localID === undefined ? record.PID : `${localID} - ${record.PID}`
    }
}
