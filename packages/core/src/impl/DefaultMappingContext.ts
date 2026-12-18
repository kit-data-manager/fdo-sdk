import type {
    CompleteLocalFDORecord,
    ContinuousResolveAdapter,
    FDORecord,
    FDOGraph,
    LocalFDORecord,
    MappingContext,
    ReadOnlyFDOGraph,
} from "../interfaces/index.js"
import type { LocalID, MappingResult, PID } from "../types.js"
import { DefaultLocalFDORecord } from "./DefaultLocalFDORecord.js"
import { LocalFDOGraph } from "./LocalFDOGraph.js"
import { PublishedFDOGraph } from "./PublishedFDOGraph.js"

export class DefaultMappingContext implements MappingContext {
    readonly #localGraph = new LocalFDOGraph()
    #remoteGraph: ReadOnlyFDOGraph<CompleteLocalFDORecord>

    protected constructor(
        readonly mappingPID: PID,
        remoteGraph: ReadOnlyFDOGraph<CompleteLocalFDORecord>,
    ) {
        this.#remoteGraph = remoteGraph
    }

    get localGraph(): Omit<FDOGraph<LocalFDORecord>, "build"> {
        return this.#localGraph
    }

    get remoteGraph(): ReadOnlyFDOGraph<CompleteLocalFDORecord> {
        const copy = new PublishedFDOGraph<CompleteLocalFDORecord>()
        for (const record of this.#remoteGraph.asArray()) {
            copy.addRecord(record)
        }
        return copy
    }

    newRecord(localID: LocalID): FDORecord {
        const record = DefaultLocalFDORecord.createLocal(localID)
        this.#localGraph.add(record)
        return record
    }

    build(): MappingResult {
        this.#localGraph.build()
        const deleted = new Set<PID>()
        const created = new LocalFDOGraph()
        const updated = new LocalFDOGraph()

        for (const existingRecord of this.#remoteGraph.asArray()) {
            if (!this.#localGraph.get(existingRecord.localID)) {
                deleted.add(existingRecord.PID)
            }
        }

        for (const newRecord of this.#localGraph.asArray()) {
            const existingRecord = this.#remoteGraph.get(newRecord.localID)
            if (!existingRecord) {
                created.add(newRecord)
            } else {
                // The record exists in the remote graph: it is published again
                // with the PID it was published with, so that publishing
                // overwrites the existing record instead of creating a new
                // one.
                ;(newRecord as { PID: PID }).PID = existingRecord.PID
                updated.add(newRecord)
            }
        }

        return {
            mappingPID: this.mappingPID,
            create: created,
            update: updated,
            delete: Array.from(deleted),
        }
    }

    static async fromRemoteGraph(
        mappingPID: PID,
        resolver: ContinuousResolveAdapter,
    ) {
        const graph = await resolver.resolveMappingRecords(mappingPID)
        return new DefaultMappingContext(mappingPID, graph)
    }

    static mint(mappingPID: PID) {
        return new DefaultMappingContext(mappingPID, new PublishedFDOGraph())
    }
}
