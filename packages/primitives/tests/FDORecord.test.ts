import { describe, it, expect } from "vitest"
import {
    Attribute,
    type FDORecord,
    type LocalFDORecord,
    keep,
    reference,
    referenceBidi,
    skip,
    DefaultFDORecord,
    DefaultLocalFDORecord,
} from "../src/index.js"
import {
    DataAttribute,
    ProfileAttribute,
    TypeAttribute,
} from "../src/type-system/attributes.js"
import { RootProfile } from "../src/type-system/profiles.js"
import { Profile } from "../src/impl/Profile.js"

const datasetNameAttr = Attribute.makeSyntax({
    name: "datasetName",
    pid: "some/pid1",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const authorsAttr = Attribute.makeSyntax({
    name: "authors",
    pid: "some/pid2",
    cardinality: "0..*",
    primitiveDataType: "string",
})

const dateCreatedAttr = Attribute.makeSyntax({
    name: "dateCreated",
    pid: "some/pid3",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const testAttr = Attribute.makeSyntax({
    name: "testAttr",
    pid: "TEST/testAttr",
    cardinality: "0..*",
    primitiveDataType: "string",
})

const srcAttr = Attribute.makeAttrRef({
    name: "srcAttr",
    pid: "TEST/srcAttr",
    cardinality: "0..*",
})

const fromAttr = Attribute.makeAttrRef({
    name: "from",
    pid: "TEST/from",
    cardinality: "0..*",
})

const toAttr = Attribute.makeAttrRef({
    name: "to",
    pid: "TEST/to",
    cardinality: "0..*",
})

const typeIdentifierAttr = Attribute.makeAttrRef({
    name: "typeIdentifier",
    pid: "TEST/typeIdentifier",
    cardinality: "0..1",
})

const conformsToAttr = Attribute.makeProfileRef({
    name: "conformsTo",
    pid: "some/pid4",
    cardinality: "0..*",
})

const HMCProfile = Profile.make({
    pid: "profile/pid",
    name: "HMC Profile",
    attributes: [datasetNameAttr, authorsAttr, dateCreatedAttr, conformsToAttr],
})

describe("FDORecord (via DefaultLocalFDORecord)", () => {
    describe("construction", () => {
        it("sets localID and leaves PID undefined when no PID is given", () => {
            const r = new DefaultLocalFDORecord("LOCAL/1")
            expect(r.localID).toBe("LOCAL/1")
            expect(r.PID).toBeUndefined()
        })

        it("sets PID when one is provided", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1", "rec/pid")
            expect(r.PID).toBe("rec/pid")
        })

        it("can be used without a local ID", () => {
            const r = new DefaultFDORecord()
            expect(r.PID).toBeUndefined()
        })
    })

    describe("set / get / has", () => {
        it("get returns undefined for a missing attribute", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(r.get("missing/pid")).toBeUndefined()
        })

        it("has returns false for missing and true for present attributes", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(r.has("a/pid")).toBe(false)
            r.set("a/pid", "v")
            expect(r.has("a/pid")).toBe(true)
        })

        it("set stores a string value retrievable by get", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("a/pid", "value")
            expect(r.get("a/pid")).toBe("value")
        })

        it("set stores an array value retrievable by get", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("a/pid", ["x", "y"])
            expect(r.get("a/pid")).toEqual(["x", "y"])
        })

        it("set overwrites an existing value without concatenating", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("a/pid", "first")
            r.set("a/pid", "second")
            expect(r.get("a/pid")).toBe("second")
        })

        it("works with attribute definitions", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set(datasetNameAttr, "value")
            expect(r.get(datasetNameAttr)).toBe("value")
            expect(r.get("some/pid1")).toBe("value")
        })

        it("get returns a deep clone (mutating the result does not affect the record)", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set(testAttr, ["x", "y"])
            const val = r.get(testAttr)
            if (Array.isArray(val)) {
                val.push("z")
            }
            expect(r.get(testAttr)).toEqual(["x", "y"])
        })

        it("set removes all reference declarations", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReference(srcAttr, "LOCAL/2")
            expect(r.get(srcAttr)).toBe("LOCAL/2")
            expect(r.getReferences()).toHaveLength(1)
            r.set(srcAttr, "other value")
            expect(r.get(srcAttr)).toBe("other value")
            expect(r.getReferences()).toHaveLength(0)
        })

        it("removes elements on remove", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("a/pid", ["x", "y"])
            r.set("b/pid", ["x", "y"])
            expect(r.getAll().size).toBe(2)
            expect(r.get("a/pid")).not.toBeUndefined()
            expect(r.get("b/pid")).not.toBeUndefined()
            r.remove("a/pid")
            expect(r.getAll().size).toBe(1)
            expect(r.get("a/pid")).toBeUndefined()
            expect(r.get("b/pid")).not.toBeUndefined()
        })

        it("throws when removing mandatory attributes", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(() => r.remove(TypeAttribute)).toThrow(
                /Cannot remove mandatory attributes/,
            )
            expect(() => r.remove(DataAttribute)).toThrow(
                /Cannot remove mandatory attributes/,
            )
            expect(() => r.remove(ProfileAttribute)).toThrow(
                /Cannot remove mandatory attributes/,
            )
        })
    })

    describe("getAll", () => {
        it("returns an empty map for a fresh record", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(r.getAll().size).toBe(0)
        })

        it("returns all set attributes", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("a/1", "v1")
            r.set("a/2", "v2")
            const all = r.getAll()
            expect(all.get("a/1")).toBe("v1")
            expect(all.get("a/2")).toBe("v2")
            expect(all.size).toBe(2)
        })

        it("returns a clone (mutating the map does not affect the record)", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("a/1", "v1")
            const all = r.getAll()
            all.set("a/2", "injected")
            all.delete("a/1")
            expect(r.has("a/1")).toBe(true)
            expect(r.get("a/2")).toBeUndefined()
        })
    })

    describe("addAttribute", () => {
        it("adds an attribute", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addAttribute(testAttr, "test")
            expect(r.get(testAttr)).toBe("test")
            expect(r.get(testAttr.pid)).toBe("test")
        })

        it("concatenates values when adding a tuple for an existing PID", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set(testAttr, "first")
            r.addAttribute(testAttr, "second")
            expect(r.get(testAttr)).toEqual(["first", "second"])
        })

        it("concatenates into an existing array value", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set(testAttr, ["x"])
            r.addAttribute(testAttr, "y")
            expect(r.get(testAttr)).toEqual(["x", "y"])
        })
    })

    describe("addRecord", () => {
        it("merges all attributes from another record", () => {
            const a: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            a.set("a/1", "v1")
            a.set("a/2", "v2")
            const b: FDORecord = new DefaultLocalFDORecord("LOCAL/2")
            b.addRecord(a)
            expect(b.get("a/1")).toBe("v1")
            expect(b.get("a/2")).toBe("v2")
        })

        it("concatenates values for overlapping PIDs when merging records", () => {
            const a: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            a.set("shared/pid", "fromA")
            const b: FDORecord = new DefaultLocalFDORecord("LOCAL/2")
            b.set("shared/pid", "fromB")
            b.addRecord(a)
            expect(b.get("shared/pid")).toEqual(["fromB", "fromA"])
        })
    })

    describe("addReference", () => {
        it("adds a reference attribute pointing at a PID target", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReference(fromAttr, "target/pid")
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("adds a reference attribute pointing at a LocalID target", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReference(fromAttr, "LOCAL/2")
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("uses the record's PID as target when given a record with a PID", () => {
            const target: LocalFDORecord = new DefaultLocalFDORecord(
                "LOCAL/2",
                "target/pid",
            )
            const r: LocalFDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReference(fromAttr, target)
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("falls back to localID when the target record has no PID", () => {
            const target: LocalFDORecord = new DefaultLocalFDORecord("LOCAL/2")
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReference(fromAttr, target)
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("concatenates with an existing value for the from-attribute", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set(fromAttr, "existing")
            r.addReference(fromAttr, "target/pid")
            expect(r.get(fromAttr)).toEqual(["existing", "target/pid"])
        })
    })

    describe("addReferenceBidi", () => {
        it("adds a reference attribute pointing at a PID target", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, "target/pid")
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("adds a reference attribute pointing at a LocalID target", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, "LOCAL/2")
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("uses the record's PID as target when given a record with a PID", () => {
            const target: LocalFDORecord = new DefaultLocalFDORecord(
                "LOCAL/2",
                "target/pid",
            )
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, target)
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("falls back to localID when the target record has no PID", () => {
            const target: LocalFDORecord = new DefaultLocalFDORecord("LOCAL/2")
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, target)
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("concatenates with an existing value for the from-attribute", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set(fromAttr, "existing")
            r.addReferenceBidi(fromAttr, toAttr, "target/pid")
            expect(r.get(fromAttr)).toEqual(["existing", "target/pid"])
        })
    })

    describe("addData / getData", () => {
        it("adds the data attribute and points 0.FDO/Data at it", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addData(datasetNameAttr, "myData")
            expect(r.get(datasetNameAttr)).toBe("myData")
            expect(r.getData()).toBe("some/pid1")
        })

        it("points 0.FDO/Data at an existing attribute when no value is given", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("data/pid", "value")
            r.addData("data/pid")
            expect(r.getData()).toBe("data/pid")
        })

        it("supports the string 'self' for physical or conceptual resources", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addData("some/pid", "self")
            expect(r.getData()).toBe("some/pid")
        })

        it("throws when declaring a missing attribute as data without a value", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(() => r.addData("missing/pid")).toThrow(/Cannot declare/)
        })
    })

    describe("addType / getType", () => {
        it("adds the type attribute and points 0.FDO/Type at it", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addType(typeIdentifierAttr, "0.TYPES/creep-experiment")
            expect(r.get(typeIdentifierAttr)).toBe("0.TYPES/creep-experiment")
            expect(r.getType()).toBe("TEST/typeIdentifier")
        })

        it("throws when declaring a missing attribute as type without a value", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(() => r.addType(typeIdentifierAttr)).toThrow(
                /Cannot declare/,
            )
        })
    })

    describe("addProfile", () => {
        it("maps profile attribute names to PIDs and adds them to the record", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "My Dataset",
                authors: ["a1", "a2"],
            })
            expect(r.get("some/pid1")).toBe("My Dataset")
            expect(r.get("some/pid2")).toEqual(["a1", "a2"])
            expect(r.getProfile()).toBe("profile/pid")
        })

        it("only adds provided attributes (optional ones are omitted)", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addProfile(HMCProfile, { datasetName: "DS", authors: "a1" })
            expect(r.has("some/pid3")).toBe(false)
        })

        it("concatenates with existing values for overlapping PIDs", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("some/pid1", "existing")
            r.addProfile(HMCProfile, { datasetName: "new", authors: "a1" })
            expect(r.get("some/pid1")).toEqual(["existing", "new"])
        })

        it("does not add skipped values", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addProfile(HMCProfile, { datasetName: skip(), authors: "a1" })
            expect(r.get("some/pid1")).toBeUndefined()
        })

        it("does not override existing values when keep is used", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.set("some/pid1", "existing")
            r.addProfile(HMCProfile, { datasetName: keep(), authors: "a1" })
            expect(r.get("some/pid1")).toBe("existing")
        })

        it("throws when keep is used but no value exists", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(() =>
                r.addProfile(HMCProfile, {
                    datasetName: keep(),
                    authors: "a1",
                }),
            ).toThrow(
                /was specified as "keep", but is not present in this record/,
            )
        })

        it("adds single references on attributes that allow them", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "DS",
                authors: "a1",
                conformsTo: reference("LOCAL/target"),
            })
            expect(r.get("some/pid4")).toBe("LOCAL/target")
            expect(r.getReferences()).toEqual([
                {
                    direction: "uni",
                    fromAttribute: "some/pid4",
                    toRecord: "LOCAL/target",
                },
            ])
        })

        it("adds multiple references and keeps primitive values", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "Test Dataset",
                conformsTo: [
                    reference("LOCAL/target1"),
                    referenceBidi("some/pid5", "LOCAL/target2"),
                    "plain",
                    referenceBidi(testAttr, "LOCAL/target3"),
                ],
            })
            expect(r.get("some/pid4")).toEqual([
                "LOCAL/target1",
                "LOCAL/target2",
                "LOCAL/target3",
                "plain",
            ])
            expect(r.getReferences()).toEqual([
                {
                    direction: "uni",
                    fromAttribute: "some/pid4",
                    toRecord: "LOCAL/target1",
                },
                {
                    direction: "bidi",
                    fromAttribute: "some/pid4",
                    inverseAttribute: "some/pid5",
                    toRecord: "LOCAL/target2",
                },
                {
                    direction: "bidi",
                    fromAttribute: "some/pid4",
                    inverseAttribute: testAttr.pid,
                    toRecord: "LOCAL/target3",
                },
            ])
        })

        it("appends each profile PID to the FDO_Profile attribute", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            const secondHMCProfile = Profile.make({
                pid: "profile/pid2",
                name: "HMC Profile 2",
                attributes: [datasetNameAttr, authorsAttr],
            })

            r.addProfile(HMCProfile, {
                datasetName: "first",
                authors: ["me", "you"],
            })
            r.addProfile(secondHMCProfile, {
                datasetName: "second",
                authors: ["ada", "grace"],
            })
            expect(r.getProfile()).toEqual(["profile/pid", "profile/pid2"])
        })

        it("can instantiate the root profile from the type-system", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addProfile(RootProfile, {
                FDO_type: TypeAttribute.pid,
                FDO_profile: RootProfile.pid,
                FDO_data: "self",
            })
            expect(r.getType()).toBe(TypeAttribute.pid)
            expect(r.getData()).toBe("self")
            expect(r.getProfile()).toContain(RootProfile.pid)
        })
    })

    describe("toString", () => {
        it("includes localID, PID and attributes", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1", "rec/a")
            r.set("some/pid", "value")
            const str = r.toString()
            expect(str).toContain("LOCAL/1")
            expect(str).toContain("rec/a")
            expect(str).toContain('"some/pid": "value"')
        })

        it("lists the PIDs of conforming profiles", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "DS",
                authors: "a1",
            })
            expect(r.toString()).toContain("profile/pid")
        })

        it("prints an empty record without failing", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(r.toString()).toContain("LOCAL/1")
        })
    })

    describe("toJSON", () => {
        it("returns the attributes as a plain pid -> value object", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1", "rec/a")
            r.set("a/pid", "value")
            r.set("b/pid", ["x", "y"])
            expect(r.toJSON()).toEqual({
                "a/pid": "value",
                "b/pid": ["x", "y"],
            })
        })

        it("returns an empty object for a record without attributes", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1")
            expect(r.toJSON()).toEqual({})
        })

        it("is used automatically by JSON.stringify", () => {
            const r: FDORecord = new DefaultLocalFDORecord("LOCAL/1", "rec/a")
            r.set("a/pid", "value")
            expect(JSON.stringify(r)).toBe('{"a/pid":"value"}')
        })
    })
})
