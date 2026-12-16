import { describe, expect, expectTypeOf, it } from "vitest"
import {
    assertIsComplete,
    Attribute,
    type CompleteFDORecord,
    DataAttribute,
    DefaultFDORecord,
    DefaultLocalFDORecord,
    type FDORecord,
    type IdentifiableFDORecord,
    keep,
    type LocalFDORecord,
    type PID,
    Profile,
    ProfileAttribute,
    reference,
    referenceBidi,
    RootProfile,
    skip,
    TypeAttribute,
} from "../src/index.js"

const baseAttr = Attribute.makeBase({
    name: "base",
    pid: "some/pid0",
    cardinality: "1..1",
})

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

const HMCProfile = Profile.makeExtends(
    {
        pid: "profile/pid",
        name: "HMC Profile",
        attributes: [
            datasetNameAttr,
            authorsAttr,
            dateCreatedAttr,
            conformsToAttr,
        ],
    },
    [RootProfile],
)

describe("FDORecord (via DefaultLocalFDORecord)", () => {
    describe("construction", () => {
        it("sets localID and leaves PID undefined when no PID is given", () => {
            const r = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(r.localID).toBe("LOCAL/1")
            expect(r.PID).toBeUndefined()
        })

        it("sets PID when one is provided", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/pid",
            )
            expect(r.PID).toBe("rec/pid")
        })

        it("can be used without a local ID", () => {
            const r = DefaultFDORecord.create()
            expect(r.PID).toBeUndefined()
        })

        it("has no ensured attributes on construction", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/pid",
            )
            expectTypeOf(r).toEqualTypeOf<FDORecord<never>>()
            expectTypeOf(r["~attributes"]).toEqualTypeOf<{}>()
        })
    })

    describe("set / get / has", () => {
        it("get returns undefined for a missing attribute", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(r.get("missing/pid")).toBeUndefined()
        })

        it("has returns false for missing and true for present attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(r.has("a/pid")).toBe(false)
            r.set("a/pid", "v")
            expect(r.has("a/pid")).toBe(true)
        })

        it("set stores a string value retrievable by get", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("a/pid", "value")
            expect(r.get("a/pid")).toBe("value")
        })

        it("set stores an array value retrievable by get", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("a/pid", ["x", "y"])
            expect(r.get("a/pid")).toEqual(["x", "y"])
        })

        it("set overwrites an existing value without concatenating", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("a/pid", "first")
            r.set("a/pid", "second")
            expect(r.get("a/pid")).toBe("second")
        })

        it("works with attribute definitions", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set(datasetNameAttr, "value")
            expect(r.get(datasetNameAttr)).toBe("value")
            expect(r.get("some/pid1")).toBe("value")
        })

        it("get returns a deep clone (mutating the result does not affect the record)", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set(testAttr, ["x", "y"])
            const val = r.get(testAttr)
            if (Array.isArray(val)) {
                val.push("z")
            }
            expect(r.get(testAttr)).toEqual(["x", "y"])
        })

        it("set removes all reference declarations", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReference(srcAttr, "LOCAL/2")
            expect(r.get(srcAttr)).toBe("LOCAL/2")
            expect(r.getReferences()).toHaveLength(1)
            r.set(srcAttr, "other value")
            expect(r.get(srcAttr)).toBe("other value")
            expect(r.getReferences()).toHaveLength(0)
        })

        it("removes elements on remove", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("a/pid", ["x", "y"])
            r.set("b/pid", ["x", "y"])
            expect(r.asMap().size).toBe(2)
            expect(r.get("a/pid")).not.toBeUndefined()
            expect(r.get("b/pid")).not.toBeUndefined()
            r.remove("a/pid")
            expect(r.asMap().size).toBe(1)
            expect(r.get("a/pid")).toBeUndefined()
            expect(r.get("b/pid")).not.toBeUndefined()
        })

        it("throws when removing mandatory attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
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

        it("respects the ensured attributes in get and set", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.get(baseAttr)).toEqualTypeOf<string | undefined>()
            expectTypeOf(r.get(fromAttr)).toEqualTypeOf<
                string | string[] | undefined
            >()
            const r1 = r.set(baseAttr, "target/pid").set(fromAttr, "target/pid")
            expectTypeOf(r1.get(baseAttr)).toEqualTypeOf<string>()
            expectTypeOf(r1.get(fromAttr)).toEqualTypeOf<string | string[]>()
        })

        it("asserts the existence of a mandatory attribute with has", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<
                string | undefined
            >()
            if (r.has(datasetNameAttr)) {
                expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<string>()
            }
        })

        it("asserts the existence of an optional attribute with has", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.get(fromAttr)).toEqualTypeOf<
                string | string[] | undefined
            >()
            if (r.has(fromAttr)) {
                expectTypeOf(r.get(fromAttr)).toEqualTypeOf<string | string[]>()
            }
        })
    })

    describe("getAll", () => {
        it("returns an empty map for a fresh record", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(r.asMap().size).toBe(0)
        })

        it("returns all set attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("a/1", "v1")
            r.set("a/2", "v2")
            const all = r.asMap()
            expect(all.get("a/1")).toBe("v1")
            expect(all.get("a/2")).toBe("v2")
            expect(all.size).toBe(2)
        })

        it("returns a clone (mutating the map does not affect the record)", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("a/1", "v1")
            const all = r.asMap()
            all.set("a/2", "injected")
            all.delete("a/1")
            expect(r.has("a/1")).toBe(true)
            expect(r.get("a/2")).toBeUndefined()
        })
    })

    describe("addAttribute", () => {
        it("adds an attribute", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.add(testAttr, "test")
            expect(r.get(testAttr)).toBe("test")
            expect(r.get(testAttr.pid)).toBe("test")
        })

        it("concatenates values when adding a tuple for an existing PID", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set(testAttr, "first")
            r.add(testAttr, "second")
            expect(r.get(testAttr)).toEqual(["first", "second"])
        })

        it("concatenates into an existing array value", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set(testAttr, ["x"])
            r.add(testAttr, "y")
            expect(r.get(testAttr)).toEqual(["x", "y"])
        })

        it("adds the passed attribute to the ensured attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<
                string | undefined
            >()
            const r1 = r.add(datasetNameAttr, "target/pid")
            expectTypeOf(r1.get(datasetNameAttr)).toEqualTypeOf<string>()
        })
    })

    describe("addRecord", () => {
        it("merges all attributes from another record", () => {
            const a: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            a.set("a/1", "v1")
            a.set("a/2", "v2")
            const b: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/2")
            b.addRecord(a)
            expect(b.get("a/1")).toBe("v1")
            expect(b.get("a/2")).toBe("v2")
        })

        it("concatenates values for overlapping PIDs when merging records", () => {
            const a: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            a.set("shared/pid", "fromA")
            const b: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/2")
            b.set("shared/pid", "fromB")
            b.addRecord(a)
            expect(b.get("shared/pid")).toEqual(["fromB", "fromA"])
        })
    })

    describe("addReference", () => {
        it("adds a reference attribute pointing at a PID target", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReference(fromAttr, "target/pid")
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("adds a reference attribute pointing at a LocalID target", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReference(fromAttr, "LOCAL/2")
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("uses the record's PID as target when given a record with a PID", () => {
            const target: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "target/pid",
            )
            const r: LocalFDORecord =
                DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReference(fromAttr, target)
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("falls back to localID when the target record has no PID", () => {
            const target: LocalFDORecord =
                DefaultLocalFDORecord.createLocal("LOCAL/2")
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReference(fromAttr, target)
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("concatenates with an existing value for the from-attribute", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set(fromAttr, "existing")
            r.addReference(fromAttr, "target/pid")
            expect(r.get(fromAttr)).toEqual(["existing", "target/pid"])
        })

        it("throws if the target record has no PID or LocalID", () => {
            const invalidRecord = {} as unknown as LocalFDORecord
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(() => r.addReference(fromAttr, invalidRecord)).toThrow(
                /Cannot add reference to target because target has no PID and no LocalID/,
            )
        })

        it("adds the passed attribute to the ensured attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.get(fromAttr)).toEqualTypeOf<
                string | string[] | undefined
            >()
            const r1 = r.addReference(fromAttr, "target/pid")
            expectTypeOf(r1.get(fromAttr)).toEqualTypeOf<string | string[]>()
        })
    })

    describe("addReferenceBidi", () => {
        it("adds a reference attribute pointing at a PID target", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, "target/pid")
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("adds a reference attribute pointing at a LocalID target", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, "LOCAL/2")
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("uses the record's PID as target when given a record with a PID", () => {
            const target: LocalFDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/2",
                "target/pid",
            )
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, target)
            expect(r.get(fromAttr)).toBe("target/pid")
        })

        it("falls back to localID when the target record has no PID", () => {
            const target: LocalFDORecord =
                DefaultLocalFDORecord.createLocal("LOCAL/2")
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addReferenceBidi(fromAttr, toAttr, target)
            expect(r.get(fromAttr)).toBe("LOCAL/2")
        })

        it("concatenates with an existing value for the from-attribute", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set(fromAttr, "existing")
            r.addReferenceBidi(fromAttr, toAttr, "target/pid")
            expect(r.get(fromAttr)).toEqual(["existing", "target/pid"])
        })

        it("throws if the target record has no PID or LocalID", () => {
            const invalidRecord = {} as unknown as LocalFDORecord
            const r: FDORecord = DefaultFDORecord.create()
            expect(() =>
                r.addReferenceBidi(fromAttr, toAttr, invalidRecord),
            ).toThrow(
                /Cannot add reference to target because target has no PID and no LocalID/,
            )
        })

        it("adds the passed attribute to the ensured attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.get(fromAttr)).toEqualTypeOf<
                string | string[] | undefined
            >()
            const r1 = r.addReferenceBidi(fromAttr, toAttr, "target/pid")
            expectTypeOf(r1.get(fromAttr)).toEqualTypeOf<string | string[]>()
        })
    })

    describe("addData / getData", () => {
        it("adds the data attribute and points 0.FDO/Data at it", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addData(datasetNameAttr, "myData")
            expect(r.get(datasetNameAttr)).toBe("myData")
            expect(r.getData()).toBe("some/pid1")
        })

        it("points 0.FDO/Data at an existing attribute when no value is given", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("data/pid", "value")
            r.addData("data/pid")
            expect(r.getData()).toBe("data/pid")
        })

        it("supports the string 'self' for physical or conceptual resources", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addData("some/pid", "self")
            expect(r.getData()).toBe("some/pid")
        })

        it("throws when declaring a missing attribute as data without a value", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(() => r.addData("missing/pid")).toThrow(/Cannot declare/)
            expect(() => r.addData(datasetNameAttr)).toThrow(/Cannot declare/)
        })

        it("adds the data attribute and the passed attribute to the ensured attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.getData()).toEqualTypeOf<
                string | string[] | undefined
            >()
            expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<
                string | undefined
            >()
            const r1 = r.addData(datasetNameAttr, "self")
            expectTypeOf(r1.getData()).toEqualTypeOf<string | string[]>()
            expectTypeOf(r1.get(datasetNameAttr)).toEqualTypeOf<string>()
        })
    })

    describe("addType / getType", () => {
        it("adds the type attribute and points 0.FDO/Type at it", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addType(typeIdentifierAttr, "0.TYPES/creep-experiment")
            expect(r.get(typeIdentifierAttr)).toBe("0.TYPES/creep-experiment")
            expect(r.getType()).toBe("TEST/typeIdentifier")
        })

        it("throws when declaring a missing attribute as type without a value", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(() => r.addType(typeIdentifierAttr)).toThrow(
                /Cannot declare/,
            )
            expect(() => r.addType("missing/pid")).toThrow(/Cannot declare/)
        })

        it("doesn't throw if no value is given and the target attribute exists", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.add(typeIdentifierAttr, "test")
            expect(() => r.addType(typeIdentifierAttr)).not.toThrow(
                /Cannot declare/,
            )
        })

        it("adds the type attribute and the passed attribute to the ensured attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expectTypeOf(r.getType()).toEqualTypeOf<
                string | string[] | undefined
            >()
            expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<
                string | undefined
            >()
            const r1 = r.addType(datasetNameAttr, "self")
            expectTypeOf(r1.getType()).toEqualTypeOf<string | string[]>()
            expectTypeOf(r1.get(datasetNameAttr)).toEqualTypeOf<string>()
        })
    })

    describe("addProfile", () => {
        it("maps profile attribute names to PIDs and adds them to the record", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "My Dataset",
                authors: ["a1", "a2"],
            })
            expect(r.get("some/pid1")).toBe("My Dataset")
            expect(r.get("some/pid2")).toEqual(["a1", "a2"])
            expect(r.getProfile()).toBe("profile/pid")
        })

        it("only adds provided attributes (optional ones are omitted)", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addProfile(HMCProfile, { datasetName: "DS", authors: "a1" })
            expect(r.has("some/pid3")).toBe(false)
        })

        it("concatenates with existing values for overlapping PIDs", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("some/pid1", "existing")
            r.addProfile(HMCProfile, { datasetName: "new", authors: "a1" })
            expect(r.get("some/pid1")).toEqual(["existing", "new"])
        })

        it("does not add skipped values", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addProfile(HMCProfile, { datasetName: skip(), authors: "a1" })
            expect(r.get("some/pid1")).toBeUndefined()
        })

        it("does not override existing values when keep is used", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.set("some/pid1", "existing")
            r.addProfile(HMCProfile, { datasetName: keep(), authors: "a1" })
            expect(r.get("some/pid1")).toBe("existing")
        })

        it("throws when keep is used but no value exists", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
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
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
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

        it("adds references for any identified record", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            const mandatoryFromAttr = Attribute.makeRefined(fromAttr, "1..*")
            const testProfile = Profile.make({
                name: "testProfile",
                pid: "test/profile",
                attributes: [mandatoryFromAttr],
            })
            const a = DefaultLocalFDORecord.createLocal("LOCAL/target")
            const b = DefaultFDORecord.create("20.26/test")
                .addType("some/pid1", "test")
                .addData("some/pid2", "test")
                .set(ProfileAttribute, "test")

            assertIsComplete(b)

            r.addProfile(testProfile, {
                from: [reference(a), reference(b)],
            })

            expect(r.get(fromAttr)).toEqual([a.localID, b.PID])
        })

        it("adds bidi single references for any identified record", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            const mandatoryFromAttr = Attribute.makeRefined(fromAttr, "1..*")
            const testProfile = Profile.make({
                name: "testProfile",
                pid: "test/profile",
                attributes: [mandatoryFromAttr],
            })
            const a = DefaultLocalFDORecord.createLocal("LOCAL/target")
            const b = DefaultFDORecord.create("20.26/test")
                .addType("some/pid1", "test")
                .addData("some/pid2", "test")
                .set(ProfileAttribute, "test")

            assertIsComplete(b)

            r.addProfile(testProfile, {
                from: [referenceBidi(toAttr, a), referenceBidi(toAttr, b)],
            })

            expect(r.get(fromAttr)).toEqual([a.localID, b.PID])
        })

        it("adds multiple references and keeps primitive values", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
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
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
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
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addProfile(RootProfile, {
                FDO_type: TypeAttribute.pid,
                FDO_profile: RootProfile.pid,
                FDO_data: "self",
            })
            expect(r.getType()).toBe(TypeAttribute.pid)
            expect(r.getData()).toBe("self")
            expect(r.getProfile()).toContain(RootProfile.pid)
        })

        it("adds the profile attribute and all defined attributes to the ensured attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")

            expectTypeOf(r.getProfile()).toEqualTypeOf<
                string | string[] | undefined
            >()
            expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<
                string | undefined
            >()
            expectTypeOf(r.get(dateCreatedAttr)).toEqualTypeOf<
                string | undefined
            >()

            const r1 = r.addProfile(HMCProfile, {
                datasetName: "first",
                authors: ["me", "you"],
                dateCreated: "today",
            })

            expectTypeOf(r1.getProfile()).toEqualTypeOf<string | string[]>()
            expectTypeOf(r1.get(datasetNameAttr)).toEqualTypeOf<string>()
            // Date created it optional but is defined above, so not undefined
            expectTypeOf(r1.get(dateCreatedAttr)).toEqualTypeOf<string>()
            // Conforms to is optional and no defined, so stays potentially undefined
            expectTypeOf(r1.get(conformsToAttr)).toEqualTypeOf<
                string | string[] | undefined
            >()
        })

        it("accepts the root profile attributes as keys", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            const r1 = r.addProfile(RootProfile, {
                FDO_type: TypeAttribute.pid,
                FDO_profile: RootProfile.pid,
                FDO_data: "self",
            })
            expectTypeOf(r1.getType()).toEqualTypeOf<string | string[]>()
            expectTypeOf(r1.getData()).toEqualTypeOf<string | string[]>()
            expectTypeOf(r1.getProfile()).toEqualTypeOf<string | string[]>()
        })

        it("accepts inherited root attributes as optional keys on extended profiles", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            const r1 = r.addProfile(HMCProfile, {
                datasetName: "first",
                FDO_profile: "0.FDO/Other",
            })
            expectTypeOf(r1.get(datasetNameAttr)).toEqualTypeOf<string>()
            expectTypeOf(r1.getProfile()).toEqualTypeOf<string | string[]>()
        })

        it("still tracks only the attributes that were defined", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            const r1 = r.addProfile(HMCProfile, {
                datasetName: "first",
            })
            expectTypeOf(r1.get(datasetNameAttr)).toEqualTypeOf<string>()
            expectTypeOf(r1.get(dateCreatedAttr)).toEqualTypeOf<
                string | undefined
            >()
        })
    })

    describe("hasProfile", () => {
        it("returns false if the profile is not present", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(r.hasProfile(HMCProfile)).toBeFalsy()
        })

        it("returns true if the profile is present", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "first",
            })
            expect(r.hasProfile(HMCProfile)).toBeTruthy()
        })

        it("returns true if the profile is present by PID", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "first",
            })
            expect(r.hasProfile(HMCProfile.pid)).toBeTruthy()
        })

        it("returns true if the profile is present and multiple profiles are present", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")

            const secondProfile = Profile.makeExtends(
                {
                    attributes: [fromAttr],
                    name: "Second Profile",
                    pid: "second/profile",
                },
                [HMCProfile],
            )

            const thirdProfile = Profile.make({
                pid: "third/profile",
                name: "Third profile",
                attributes: [],
            })

            r.addProfile(HMCProfile, {
                datasetName: "first",
            })
            r.addProfile(secondProfile, {
                datasetName: "first",
            })
            expect(r.hasProfile(HMCProfile)).toBeTruthy()
            expect(r.hasProfile(secondProfile)).toBeTruthy()
            expect(r.hasProfile(thirdProfile)).toBeFalsy()
        })

        it("asserts the existence only of mandatory attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")

            expectTypeOf(r.getProfile()).toEqualTypeOf<
                string | string[] | undefined
            >()
            expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<
                string | undefined
            >()
            expectTypeOf(r.get(dateCreatedAttr)).toEqualTypeOf<
                string | undefined
            >()

            if (r.hasProfile(HMCProfile)) {
                expectTypeOf(r.getProfile()).toEqualTypeOf<string | string[]>()
                expectTypeOf(r.get(datasetNameAttr)).toEqualTypeOf<string>()
                expectTypeOf(r.get(dateCreatedAttr)).toEqualTypeOf<
                    string | undefined
                >()
            }
        })
    })

    describe("toString", () => {
        it("includes localID, PID and attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            r.set("some/pid", "value")
            const str = r.toString()
            expect(str).toContain("LOCAL/1")
            expect(str).toContain("rec/a")
            expect(str).toContain('"some/pid": "value"')
        })

        it("lists the PIDs of conforming profiles", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            r.addProfile(HMCProfile, {
                datasetName: "DS",
                authors: "a1",
            })
            expect(r.toString()).toContain("profile/pid")
        })

        it("prints an empty record without failing", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(r.toString()).toContain("LOCAL/1")
        })
    })

    describe("toJSON", () => {
        it("returns the attributes as a plain pid -> value object", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            r.set("a/pid", "value")
            r.set("b/pid", ["x", "y"])
            expect(r.toJSON()).toEqual({
                "a/pid": "value",
                "b/pid": ["x", "y"],
            })
        })

        it("returns an empty object for a record without attributes", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal("LOCAL/1")
            expect(r.toJSON()).toEqual({})
        })

        it("is used automatically by JSON.stringify", () => {
            const r: FDORecord = DefaultLocalFDORecord.createLocal(
                "LOCAL/1",
                "rec/a",
            )
            r.set("a/pid", "value")
            expect(JSON.stringify(r)).toBe('{"a/pid":"value"}')
        })
    })
})

describe("Class Assignability", () => {
    it("DefaultFDORecord assigns to FDORecord", () => {
        expectTypeOf(DefaultFDORecord.create()).toExtend<FDORecord>()
    })

    it("DefaultFDORecord with PID assigns to IdentifiableFDORecord", () => {
        expectTypeOf(
            DefaultFDORecord.create("test/test"),
        ).toExtend<IdentifiableFDORecord>()
    })

    it("DefaultLocalFDORecord assigns to FDORecord", () => {
        expectTypeOf(
            DefaultLocalFDORecord.createLocal("LOCAL/test"),
        ).toExtend<FDORecord>()
    })

    it("DefaultLocalFDORecord assigns to LocalFDORecord", () => {
        expectTypeOf(
            DefaultLocalFDORecord.createLocal("LOCAL/test"),
        ).toExtend<LocalFDORecord>()
    })

    it("DefaultLocalFDORecord with PID retains PID type", () => {
        expectTypeOf(
            DefaultLocalFDORecord.createLocal("LOCAL/test", "test/test"),
        ).toExtend<{ PID: PID }>()
    })

    it("DefaultFDORecord with core attribute assigns to CompleteFDORecord", () => {
        expectTypeOf(
            DefaultFDORecord.create("test/test")
                .set(TypeAttribute, "Test")
                .set(ProfileAttribute, "test")
                .set(DataAttribute, "test"),
        ).toExtend<CompleteFDORecord>()
    })
})
