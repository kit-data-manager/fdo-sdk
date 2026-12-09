import { describe, it, expect, expectTypeOf } from "vitest"
import {
    assertIsComplete,
    assertIsCompleteLocal,
    assertIsLocal,
    type CompleteFDORecord,
    type CompleteLocalFDORecord,
    DefaultFDORecord,
    DefaultLocalFDORecord,
    type FDORecord,
    getRecordIdentifier,
    type IdentifiableFDORecord,
    isComplete,
    isCompleteLocal,
    isLocal,
    type LocalFDORecord,
    ProfileAttribute,
    toArray,
} from "../src/index.js"

function completeRecord(pid: string = "rec/pid"): FDORecord {
    return new DefaultFDORecord(pid)
        .addType("some/type", "test")
        .addData("some/data", "test")
        .set(ProfileAttribute, "test")
}

function completeLocalRecord(): FDORecord {
    return new DefaultLocalFDORecord("LOCAL/1", "rec/pid")
        .addType("some/type", "test")
        .addData("some/data", "test")
        .set(ProfileAttribute, "test")
}

describe("toArray", () => {
    it("wraps a single value in an array", () => {
        expect(toArray("value")).toEqual(["value"])
        expect(toArray(42)).toEqual([42])
    })

    it("returns the array unchanged when given an array", () => {
        expect(toArray(["a", "b"])).toEqual(["a", "b"])
    })

    it("returns the same array instance when given an array", () => {
        const arr = ["a", "b"]
        expect(toArray(arr)).toBe(arr)
    })

    it("narrows the type to an array", () => {
        expectTypeOf(toArray("value")).toEqualTypeOf<string[]>()
        expectTypeOf(toArray(["a", "b"])).toEqualTypeOf<string[]>()
    })
})

describe("isLocalRecord", () => {
    it("returns true if the record has a local ID", () => {
        const r: FDORecord = new DefaultLocalFDORecord("LOCAL/id")

        expect(isLocal(r)).toBeTruthy()
    })

    it("returns false if the record has no local ID", () => {
        const r: FDORecord = new DefaultFDORecord("LOCAL/id")

        expect(isLocal(r)).toBeFalsy()
    })

    it("correctly narrows the type", () => {
        const r: FDORecord = new DefaultLocalFDORecord("LOCAL/id")
        expectTypeOf(r).toEqualTypeOf<FDORecord>()
        expectTypeOf(r).not.toEqualTypeOf<LocalFDORecord>()

        if (isLocal(r)) {
            expectTypeOf(r).not.toEqualTypeOf<FDORecord>()
            expectTypeOf(r).toEqualTypeOf<LocalFDORecord>()
        }
    })
})

describe("isComplete", () => {
    it("returns true for a record with a PID and all mandatory attributes", () => {
        const r: FDORecord = completeRecord()

        expect(isComplete(r)).toBeTruthy()
    })

    it("returns false for a record without a PID", () => {
        const r: FDORecord = new DefaultFDORecord()

        expect(isComplete(r)).toBeFalsy()
    })

    it("returns false when the type attribute is missing", () => {
        const r: FDORecord = new DefaultFDORecord("rec/pid")
            .addData("some/data", "test")
            .set(ProfileAttribute, "test")

        expect(isComplete(r)).toBeFalsy()
    })

    it("returns false when the data attribute is missing", () => {
        const r: FDORecord = new DefaultFDORecord("rec/pid")
            .addType("some/type", "test")
            .set(ProfileAttribute, "test")

        expect(isComplete(r)).toBeFalsy()
    })

    it("returns false when the profile attribute is missing", () => {
        const r: FDORecord = new DefaultFDORecord("rec/pid")
            .addType("some/type", "test")
            .addData("some/data", "test")

        expect(isComplete(r)).toBeFalsy()
    })

    it("returns false for a local record without a PID", () => {
        const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")

        expect(isComplete(r)).toBeFalsy()
    })

    it("correctly narrows the type", () => {
        const r: FDORecord = completeRecord()
        expectTypeOf(r).toEqualTypeOf<FDORecord>()
        expectTypeOf(r).not.toEqualTypeOf<CompleteFDORecord>()

        if (isComplete(r)) {
            expectTypeOf(r).not.toEqualTypeOf<FDORecord>()
            expectTypeOf(r).toEqualTypeOf<CompleteFDORecord>()
        }
    })
})

describe("isCompleteLocal", () => {
    it("returns true for a complete local record", () => {
        const r: FDORecord = completeLocalRecord()

        expect(isCompleteLocal(r)).toBeTruthy()
    })

    it("returns false for a local record without a PID", () => {
        const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")

        expect(isCompleteLocal(r)).toBeFalsy()
    })

    it("returns false for a complete but non-local record", () => {
        const r: FDORecord = completeRecord()

        expect(isCompleteLocal(r)).toBeFalsy()
    })

    it("correctly narrows the type", () => {
        const r: FDORecord = completeLocalRecord()
        expectTypeOf(r).toEqualTypeOf<FDORecord>()

        if (isCompleteLocal(r)) {
            expectTypeOf(r).toEqualTypeOf<CompleteLocalFDORecord>()
        }
    })
})

describe("assertIsLocal", () => {
    it("does not throw for a local record", () => {
        const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")

        expect(() => assertIsLocal(r)).not.toThrow()
    })

    it("throws for a record without a local ID", () => {
        const r: FDORecord = new DefaultFDORecord("rec/pid")

        expect(() => assertIsLocal(r)).toThrow(/assertIsLocal failed/)
    })

    it("passes the record as the error cause", () => {
        const r: FDORecord = new DefaultFDORecord("rec/pid")

        let caught: unknown
        try {
            assertIsLocal(r)
        } catch (e) {
            caught = e
        }

        expect(caught).toMatchObject({ cause: r })
    })

    it("narrows the type after a successful assertion", () => {
        let r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")

        assertIsLocal(r)

        expectTypeOf(r).toEqualTypeOf<LocalFDORecord>()
    })
})

describe("assertIsComplete", () => {
    it("does not throw for a complete record", () => {
        const r: FDORecord = completeRecord()

        expect(() => assertIsComplete(r)).not.toThrow()
    })

    it("throws for a record without a PID", () => {
        const r: FDORecord = new DefaultFDORecord()

        expect(() => assertIsComplete(r)).toThrow(/assertIsComplete failed/)
    })

    it("throws for a record missing mandatory attributes", () => {
        const r: FDORecord = new DefaultFDORecord("rec/pid").addType(
            "some/type",
            "test",
        )

        expect(() => assertIsComplete(r)).toThrow(/assertIsComplete failed/)
    })

    it("passes the record as the error cause", () => {
        const r: FDORecord = new DefaultFDORecord()

        let caught: unknown
        try {
            assertIsComplete(r)
        } catch (e) {
            caught = e
        }

        expect(caught).toMatchObject({ cause: r })
    })

    it("narrows the type after a successful assertion", () => {
        let r: FDORecord = completeRecord()

        assertIsComplete(r)

        expectTypeOf(r).toEqualTypeOf<CompleteFDORecord>()
    })
})

describe("assertIsCompleteLocal", () => {
    it("does not throw for a complete local record", () => {
        const r: FDORecord = completeLocalRecord()

        expect(() => assertIsCompleteLocal(r)).not.toThrow()
    })

    it("throws for a complete but non-local record", () => {
        const r: FDORecord = completeRecord()

        expect(() => assertIsCompleteLocal(r)).toThrow(
            /assertIsCompleteLocal failed/,
        )
    })

    it("throws for a local but incomplete record", () => {
        const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")

        expect(() => assertIsCompleteLocal(r)).toThrow(
            /assertIsCompleteLocal failed/,
        )
    })

    it("passes the record as the error cause", () => {
        const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")

        let caught: unknown
        try {
            assertIsCompleteLocal(r)
        } catch (e) {
            caught = e
        }

        expect(caught).toMatchObject({ cause: r })
    })

    it("narrows the type after a successful assertion", () => {
        let r: FDORecord = completeLocalRecord()

        assertIsCompleteLocal(r)

        expectTypeOf(r).toEqualTypeOf<CompleteLocalFDORecord>()
    })
})

describe("getRecordIdentifier", () => {
    it("returns the PID when the record has one", () => {
        const r = completeRecord()
        assertIsComplete(r)

        expect(getRecordIdentifier(r)).toBe("rec/pid")
    })

    it("prefers the PID over the local ID", () => {
        const r = completeLocalRecord()
        assertIsCompleteLocal(r)

        expect(getRecordIdentifier(r)).toBe("rec/pid")
    })

    it("returns the local ID when the record has no PID", () => {
        const r: IdentifiableFDORecord = new DefaultLocalFDORecord("LOCAL/1")

        expect(getRecordIdentifier(r)).toBe("LOCAL/1")
    })

    it("throws when the record has neither a PID nor a local ID", () => {
        const r = new DefaultFDORecord() as unknown as IdentifiableFDORecord

        expect(() => getRecordIdentifier(r)).toThrow(/no identifier/)
    })

    it("passes the record as the error cause", () => {
        const r = new DefaultFDORecord() as unknown as IdentifiableFDORecord

        let caught: unknown
        try {
            getRecordIdentifier(r)
        } catch (e) {
            caught = e
        }

        expect(caught).toMatchObject({ cause: r })
    })
})
