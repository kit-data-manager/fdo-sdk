import { describe, expect, it, vi } from "vitest"
import {
    type CompleteLocalFDORecord,
    DataAttribute,
    DefaultLocalFDORecord,
    ProfileAttribute,
    PublishedFDOGraph,
    TypeAttribute,
} from "@fdo-sdk/primitives"
import type { ContinuousResolveAdapter } from "../src/index.js"
import { DefaultMappingContext } from "../src/index.js"

const mappingPID = "TEST/mapping"

function remoteGraphWith(
    ...records: CompleteLocalFDORecord[]
): PublishedFDOGraph<CompleteLocalFDORecord> {
    const graph = new PublishedFDOGraph<CompleteLocalFDORecord>()
    for (const record of records) {
        graph.addRecord(record as CompleteLocalFDORecord)
    }
    return graph
}

describe("DefaultMappingContext", () => {
    describe("mint", () => {
        it("creates a context with the mapping PID and an empty remote graph", () => {
            const context = DefaultMappingContext.mint(mappingPID)

            expect(context.mappingPID).toBe(mappingPID)
            expect(context.remoteGraph.asArray()).toEqual([])
        })
    })

    describe("fromRemoteGraph", () => {
        it("resolves the remote graph through the resolver", async () => {
            const remote = remoteGraphWith(
                DefaultLocalFDORecord.createLocal("LOCAL/1", "TEST/1")
                    .set(ProfileAttribute, "test/dummy")
                    .set(TypeAttribute, "test/dummy")
                    .set(DataAttribute, "test/dummy"),
            )
            const resolveMappingRecords = vi.fn(async () => remote)
            const resolver: ContinuousResolveAdapter = {
                resolveMappingRecords,
                resolveRecord: async () => undefined,
            }

            const context = await DefaultMappingContext.fromRemoteGraph(
                mappingPID,
                resolver,
            )

            expect(resolveMappingRecords).toHaveBeenCalledWith(mappingPID)
            expect(context.mappingPID).toBe(mappingPID)
            expect(context.remoteGraph.get("LOCAL/1")?.PID).toBe("TEST/1")
        })

        it("propagates failures to resolve the remote graph", async () => {
            const resolver: ContinuousResolveAdapter = {
                resolveMappingRecords: async () => {
                    throw new Error("Mapping record not found")
                },
                resolveRecord: async () => undefined,
            }

            await expect(
                DefaultMappingContext.fromRemoteGraph(mappingPID, resolver),
            ).rejects.toThrow("Mapping record not found")
        })
    })

    describe("build", () => {
        it("returns the built local graph", () => {
            const context = DefaultMappingContext.mint(mappingPID)
            context.newRecord("LOCAL/1")

            const result = context.build()

            expect(result.create.get("LOCAL/1")).toBeDefined()
            expect(result.create.get("LOCAL/1")!.PID).toBeUndefined()
            expect(result.delete).toEqual([])
        })

        it("reports the PIDs of the remote records that are not part of the mapping anymore", async () => {
            const remote1 = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "TEST/1",
            )
                .set(ProfileAttribute, "test/dummy")
                .set(TypeAttribute, "test/dummy")
                .set(DataAttribute, "test/dummy")
            const remote2 = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "TEST/2",
            )
                .set(ProfileAttribute, "test/dummy")
                .set(TypeAttribute, "test/dummy")
                .set(DataAttribute, "test/dummy")

            const remote = remoteGraphWith(remote1, remote2)
            const resolver: ContinuousResolveAdapter = {
                resolveMappingRecords: async () => remote,
                resolveRecord: async () => undefined,
            }
            const context = await DefaultMappingContext.fromRemoteGraph(
                mappingPID,
                resolver,
            )
            context.newRecord("LOCAL/1")

            const result = context.build()

            expect(result.delete).toEqual(["TEST/2"])
            // The record exists in the remote graph already, so it is updated
            // rather than created. The update carries the PID of the remote
            // record, so that publishing overwrites the existing record.
            expect(result.update.get("LOCAL/1")).toBeDefined()
            expect(result.update.get("LOCAL/1")!.PID).toBe("TEST/1")
            expect(result.create.get("LOCAL/1")).toBeUndefined()
            expect(result.update.get("LOCAL/2")).toBeUndefined()
        })

        it("realizes the bidirectional references of the local graph", () => {
            const context = DefaultMappingContext.mint(mappingPID)
            const source = context.newRecord("LOCAL/source")
            source.addReferenceBidi("attr/from", "attr/to", "LOCAL/target")
            context.newRecord("LOCAL/target")

            context.build()

            expect(context.localGraph.get("LOCAL/target")?.get("attr/to")).toBe(
                "LOCAL/source",
            )
        })
    })
})
