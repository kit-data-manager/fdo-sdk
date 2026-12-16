import { describe, expect, it } from "vitest"
import type { FDOGraph, FDORecord, LocalFDORecord } from "../src/index.js"
import { DefaultLocalFDORecord, LocalFDOGraph } from "../src/index.js"

describe("LocalFDOGraph", () => {
    describe("construction", () => {
        it("starts with no records", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            expect(graph.asArray()).toEqual([])
        })
    })

    describe("addRecord / getRecords", () => {
        it("returns all added records", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const b: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/2")
            graph.add(a)
            graph.add(b)
            expect(graph.asArray()).toEqual([a, b])
        })

        it("returns a new array each time (mutating it does not affect the graph)", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1"))
            const records = graph.asArray()
            records.pop()
            expect(graph.asArray()).toHaveLength(1)
        })

        it("throws when a record with the same id already exists", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const original = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            graph.add(original)
            const replacement: FDORecord =
                DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(() => graph.add(replacement)).toThrow()
            expect(graph.asArray()).toEqual([original])
            expect(graph.get("LOCAL/1")).toBe(original)
            expect(graph.get("rec/a")).toBeDefined()
        })

        it("replaces an existing record with the same localID when overwrite is true", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/a"))
            const replacement: FDORecord =
                DefaultLocalFDORecord.createLocal("LOCAL/1")
            graph.add(replacement, { overwrite: true })
            expect(graph.asArray()).toEqual([replacement])
            expect(graph.get("LOCAL/1")).toBe(replacement)
            expect(graph.get("rec/a")).toBeUndefined()
        })

        it("does not re-index the PID when a record with the same localID is replaced and overwrite is false", () => {
            const graph: LocalFDOGraph = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/a"))
            expect(() =>
                graph.add(
                    DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/b"),
                ),
            ).toThrow()
            expect(graph.get("rec/a")?.localID).toBe("LOCAL/1")
            expect(graph.get("rec/b")).toBeUndefined()
        })

        it("re-indexes the PID when a record with the same localID is replaced and overwrite is true", () => {
            const graph: LocalFDOGraph = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/a"))
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/b"), {
                overwrite: true,
            })
            expect(graph.get("rec/a")).toBeUndefined()
            expect(graph.get("rec/b")?.localID).toBe("LOCAL/1")
        })
    })

    describe("newRecord", () => {
        it("creates a new record with the given local ID and adds it to the graph", () => {
            const graph = new LocalFDOGraph()
            const record = graph.newRecord("LOCAL/1")
            expect(record).toBeDefined()
            expect(graph.get("LOCAL/1")).toBeDefined()
        })

        it("creates a new record with the given local ID and replaces records with the same local id in the graph", () => {
            const graph = new LocalFDOGraph()
            const a = graph.newRecord("LOCAL/1")
            expect(a).toBeDefined()
            expect(graph.get("LOCAL/1")).toBe(a)

            const b = graph.newRecord("LOCAL/1", { overwrite: true })
            expect(b).toBeDefined()
            expect(graph.get("LOCAL/1")).toBe(b)
        })
    })

    describe("getRecord", () => {
        it("finds a record by localID", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const r: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            graph.add(r)
            expect(graph.get("LOCAL/1")).toBe(r)
        })

        it("finds a record by PID", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const r: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            graph.add(r)
            expect(graph.get("rec/a")).toBe(r)
        })

        it("finds a PID-less record by localID", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            graph.add(r)
            expect(graph.get("LOCAL/1")).toBe(r)
        })

        it("returns undefined for an unknown id", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/a"))
            expect(graph.get("LOCAL/missing")).toBeUndefined()
            expect(graph.get("rec/missing")).toBeUndefined()
        })
    })

    describe("removeRecord", () => {
        it("removes a PID-less record by localID", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1"))
            graph.remove("LOCAL/1")
            expect(graph.asArray()).toEqual([])
        })

        it("removes a record by PID and clears both lookups", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/a"))
            graph.remove("rec/a")
            expect(graph.asArray()).toEqual([])
            expect(graph.get("LOCAL/1")).toBeUndefined()
            expect(graph.get("rec/a")).toBeUndefined()
        })

        it("only removes the matching record when multiple exist", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const keep: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "rec/b",
            )
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1", "rec/a"))
            graph.add(keep)
            graph.remove("LOCAL/1")
            expect(graph.asArray()).toEqual([keep])
        })

        it("does nothing for an unknown id", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            graph.add(r)
            expect(() => graph.remove("rec/missing")).not.toThrow()
            expect(graph.asArray()).toEqual([r])
        })
    })

    describe("findRecord", () => {
        it("returns the first record matching the predicate", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const b: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "rec/b",
            )
            graph.add(a)
            graph.add(b)
            expect(graph.find((r) => r.PID === "rec/b")).toBe(b)
        })

        it("returns undefined when no record matches", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            graph.add(DefaultLocalFDORecord.createLocal("LOCAL/1"))
            expect(graph.find(() => false)).toBeUndefined()
        })
    })

    describe("build", () => {
        it("adds a back-reference via the toAttribute on the target record", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const b: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "rec/b",
            )
            graph.add(a)
            graph.add(b)

            a.addReferenceBidi("has/data", "belongs/to", b)

            graph.build()

            expect(b.get("belongs/to")).toBe("rec/a")
        })

        it("uses the source record's localID as back-reference when it has no PID", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: LocalFDORecord =
                DefaultLocalFDORecord.createLocal("LOCAL/1")
            const b: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "rec/b",
            )
            graph.add(a)
            graph.add(b)

            a.addReferenceBidi("has/data", "belongs/to", b)

            graph.build()

            expect(b.get("belongs/to")).toBe("LOCAL/1")
        })

        it("resolves the target by localID", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const b: LocalFDORecord =
                DefaultLocalFDORecord.createLocal("LOCAL/2")
            graph.add(a)
            graph.add(b)

            a.addReferenceBidi("has/data", "belongs/to", b)

            graph.build()

            expect(b.get("belongs/to")).toBe("rec/a")
        })

        it("leaves the forward reference in place on the source record", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const b: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "rec/b",
            )
            graph.add(a)
            graph.add(b)

            a.addReferenceBidi("has/data", "belongs/to", b)
            graph.build()

            expect(a.get("has/data")).toBe("rec/b")
            expect(a.getReferences()).toHaveLength(1)
            expect(b.getReferences()).toHaveLength(0)
        })

        it("concatenates back-references from multiple sources", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const c: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/3",
                "rec/c",
            )
            const b: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "rec/b",
            )
            graph.add(a)
            graph.add(c)
            graph.add(b)

            a.addReferenceBidi("has/data", "belongs/to", b)
            c.addReferenceBidi("has/data", "belongs/to", b)

            graph.build()

            expect(b.get("belongs/to")).toEqual(["rec/a", "rec/c"])
        })

        it("does not add back-references for unidirectional references", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const c: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/3",
                "rec/c",
            )
            const b: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "rec/b",
            )
            graph.add(a)
            graph.add(c)
            graph.add(b)

            a.addReference("has/data", b)
            c.addReference("has/data", b)

            graph.build()

            expect(b.has("belongs/to")).toBe(false)
            expect(b.asMap().size).toBe(0)
        })

        it("throws on bidirectional references to records that are not in the local graph", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            graph.add(a)

            a.addReferenceBidi("has/data", "is/dataFor", "LOCAL/missing")

            expect(() => graph.build()).toThrow()
            expect(a.get("has/data")).toBe("LOCAL/missing")
        })

        it("throws when built twice or more", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            graph.add(a)

            a.addReference("has/data", "LOCAL/missing")

            expect(() => graph.build()).not.toThrow()
            expect(() => graph.build()).toThrow()
            expect(() => graph.build()).toThrow()
        })
    })

    describe("toString", () => {
        it("prints all record toStrings separated by newlines", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            const b: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/2")
            graph.add(a)
            graph.add(b)
            expect(graph.toString()).toBe(`${a.toString()}\n${b.toString()}`)
        })

        it("is empty for an empty graph", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            expect(graph.toString()).toBe("")
        })
    })

    describe("toJSON", () => {
        it("returns an array of the record JSON objects", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            const a: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            const b: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/2")
            a.set("a/pid", "value-a")
            b.set("b/pid", "value-b")
            graph.add(a)
            graph.add(b)
            expect(graph.toJSON()).toEqual({
                "LOCAL/1 - unpublished": { "a/pid": "value-a" },
                "LOCAL/2 - unpublished": { "b/pid": "value-b" },
            })
        })

        it("returns an empty record for an empty graph", () => {
            const graph: FDOGraph<LocalFDORecord> = new LocalFDOGraph()
            expect(graph.toJSON()).toEqual({})
        })
    })
})
