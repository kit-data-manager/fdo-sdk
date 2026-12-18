import { describe, expect, it } from "vitest"
import {
    type CompleteFDORecord,
    DataAttribute,
    DefaultFDORecord,
    DefaultLocalFDORecord,
    type LocalID,
    type PID,
    ProfileAttribute,
    PublishedFDOGraph,
    TypeAttribute,
} from "../src/index.js"

function publishedRecord(pid: PID): CompleteFDORecord {
    const record = DefaultFDORecord.create(pid)
        .set(TypeAttribute, "test/test")
        .set(ProfileAttribute, "test/test")
        .set(DataAttribute, "test/test")
    return record as CompleteFDORecord
}

function publishedMappedRecord(localID: LocalID, pid: PID): CompleteFDORecord {
    const record = DefaultLocalFDORecord.createLocal(localID, pid)
        .set(TypeAttribute, "test/test")
        .set(ProfileAttribute, "test/test")
        .set(DataAttribute, "test/test")
    return record as CompleteFDORecord
}

describe("PublishedFDOGraph", () => {
    describe("construction", () => {
        it("starts with no records", () => {
            const graph = new PublishedFDOGraph()
            expect(graph.asArray()).toEqual([])
        })
    })

    describe("addRecord / getRecords", () => {
        it("returns all added records", () => {
            const graph = new PublishedFDOGraph()
            const a = publishedRecord("rec/a")
            const b = publishedRecord("rec/b")
            graph.addRecord(a)
            graph.addRecord(b)
            expect(graph.asArray()).toEqual([a, b])
        })

        it("returns a new array each time (mutating it does not affect the graph)", () => {
            const graph = new PublishedFDOGraph()
            graph.addRecord(publishedRecord("rec/a"))
            const records = graph.asArray()
            records.pop()
            expect(graph.asArray()).toHaveLength(1)
        })

        it("keeps records without a local ID", () => {
            const graph = new PublishedFDOGraph()
            graph.addRecord(publishedRecord("rec/a"))
            graph.addRecord(publishedRecord("rec/b"))
            expect(graph.asArray()).toHaveLength(2)
        })

        it("replaces an existing record with the same PID", () => {
            const graph = new PublishedFDOGraph()
            const replacement = publishedRecord("rec/a")
            graph.addRecord(publishedRecord("rec/a"))
            graph.addRecord(replacement)
            expect(graph.asArray()).toEqual([replacement])
            expect(graph.get("rec/a")).toBe(replacement)
        })
    })

    describe("getRecord", () => {
        it("finds a record by PID", () => {
            const graph = new PublishedFDOGraph()
            const record = publishedRecord("rec/a")
            graph.addRecord(record)
            expect(graph.get("rec/a")).toBe(record)
        })

        it("finds a record by local ID", () => {
            const graph = new PublishedFDOGraph()
            const record = publishedMappedRecord("LOCAL/1", "rec/a")
            graph.addRecord(record)
            expect(graph.get("LOCAL/1")).toBe(record)
        })

        it("returns undefined for an unknown id", () => {
            const graph = new PublishedFDOGraph()
            graph.addRecord(publishedRecord("rec/a"))
            expect(graph.get("rec/missing")).toBeUndefined()
            expect(graph.get("LOCAL/missing")).toBeUndefined()
        })
    })

    describe("findRecord", () => {
        it("returns the first record matching the predicate", () => {
            const graph = new PublishedFDOGraph()
            const a = publishedRecord("rec/a")
            const b = publishedRecord("rec/b")
            graph.addRecord(a)
            graph.addRecord(b)
            expect(graph.find((r) => r.PID === "rec/b")).toBe(b)
        })

        it("returns undefined when no record matches", () => {
            const graph = new PublishedFDOGraph()
            graph.addRecord(publishedRecord("rec/a"))
            expect(graph.find(() => false)).toBeUndefined()
        })
    })

    describe("toString", () => {
        it("prints all record toStrings separated by newlines", () => {
            const graph = new PublishedFDOGraph()
            const a = publishedRecord("rec/a")
            const b = publishedRecord("rec/b")
            graph.addRecord(a)
            graph.addRecord(b)
            expect(graph.toString()).toBe(`${a.toString()}\n${b.toString()}`)
        })

        it("is empty for an empty graph", () => {
            const graph = new PublishedFDOGraph()
            expect(graph.toString()).toBe("")
        })
    })

    describe("toJSON", () => {
        it("returns the record JSON objects, keyed by PID", () => {
            const graph = new PublishedFDOGraph()
            const a = publishedRecord("rec/a")
            const b = publishedRecord("rec/b")
            a.set("a/pid", "value-a")
            b.set("b/pid", "value-b")
            graph.addRecord(a)
            graph.addRecord(b)
            expect(graph.toJSON()).toEqual({
                "rec/a": {
                    "0.FDO/Data": "test/test",
                    "0.FDO/Profile": "test/test",
                    "0.FDO/Type": "test/test",
                    "a/pid": "value-a",
                },
                "rec/b": {
                    "0.FDO/Data": "test/test",
                    "0.FDO/Profile": "test/test",
                    "0.FDO/Type": "test/test",
                    "b/pid": "value-b",
                },
            })
        })

        it("uses the local ID in the key when the record has one", () => {
            const graph = new PublishedFDOGraph()
            const record = publishedMappedRecord("LOCAL/1", "rec/a")
            graph.addRecord(record)
            expect(graph.toJSON()).toEqual({
                "LOCAL/1 - rec/a": {
                    "0.FDO/Data": "test/test",
                    "0.FDO/Profile": "test/test",
                    "0.FDO/Type": "test/test",
                },
            })
        })

        it("returns an empty record for an empty graph", () => {
            const graph = new PublishedFDOGraph()
            expect(graph.toJSON()).toEqual({})
        })
    })
})
