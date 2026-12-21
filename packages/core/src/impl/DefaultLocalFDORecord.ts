import type {
    AttrTypeWithCardinality,
    DefaultAttributeDef,
    LocalFDORecord,
} from "../interfaces/index.js"
import { type LocalID, type PID } from "../types.js"
import { DefaultFDORecord } from "./DefaultFDORecord.js"

/**
 * {@link FDORecord} implementation that can hold a local ID. The local ID
 * will be replaced by the publisher service with a PID.
 */
export class DefaultLocalFDORecord<EnsuredAttributes extends string = never>
    extends DefaultFDORecord<EnsuredAttributes>
    implements LocalFDORecord<EnsuredAttributes>
{
    readonly localID: LocalID

    protected constructor(localID: LocalID, pid?: PID) {
        super(pid)
        this.localID = localID
    }

    static createLocal(localID: LocalID): DefaultLocalFDORecord
    static createLocal(
        localID: LocalID,
        pid: PID,
    ): DefaultLocalFDORecord & { PID: PID }
    static createLocal(localID: LocalID, pid?: PID) {
        return new DefaultLocalFDORecord(localID, pid)
    }

    protected getDebugIdentifier(): string {
        return `(localID: ${this.localID}, PID: ${this.PID})`
    }

    toJSON(
        withIdentifiers = false,
    ): Record<string, AttrTypeWithCardinality<DefaultAttributeDef>> {
        return {
            ...(withIdentifiers && { LocalID: this.localID }),
            ...super.toJSON(withIdentifiers),
        }
    }

    toString(): string {
        return JSON.stringify(
            {
                localID: this.localID,
                PID: this.PID,
                attributes: Object.fromEntries(this.attributes),
                references: this.references,
            },
            null,
            2,
        )
    }
}
