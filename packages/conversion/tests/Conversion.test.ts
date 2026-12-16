import { describe, expect, it } from "vitest"
import type { AnyAttributeDef, CompleteFDORecord } from "@fdo-sdk/primitives"
import {
    AllowedAttributeInCombinationAttribute,
    AllowedAttributeInUnionAttribute,
    Attribute,
    AttributeAttribute,
    DataAttribute,
    DefaultFDORecord,
    ImportVocabularyAttribute,
    NameAttribute,
    Profile,
    ProfileAttribute,
    PublishedFDOGraph,
    SPARQLCheckAttribute,
    toArray,
    TypeAttribute,
} from "@fdo-sdk/primitives"
import { DefaultRecordConverter } from "../src/index.js"

const converter = new DefaultRecordConverter()

const innerDef = Attribute.makeSyntax({
    name: "inner",
    pid: "t/inner",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const nameDef = Attribute.makeSyntax({
    name: "name",
    pid: "t/name",
    cardinality: "1..1",
    primitiveDataType: "string",
    regex: "^[a-z]+$",
})

const activeDef = Attribute.makeSyntax({
    name: "active",
    pid: "t/active",
    cardinality: "0..1",
    primitiveDataType: "boolean",
})

const tagsDef = Attribute.makeSyntax({
    name: "tags",
    pid: "t/tags",
    cardinality: "0..*",
    primitiveDataType: "string",
    whitelist: ["a", "b"],
})

const rangeDef = Attribute.makeSyntax({
    name: "range",
    pid: "t/range",
    cardinality: "0..1",
    primitiveDataType: "number",
    numericInterval: "(10, 20)",
})

const noteDef = Attribute.makeBase({
    name: "note",
    pid: "t/note",
    cardinality: "0..1",
})

const relatedDef = Attribute.makeProfileRef({
    name: "related",
    pid: "t/related",
    cardinality: "0..1",
    allowedProfiles: "p/other",
})

const targetDef = Attribute.makeAttrRef({
    name: "target",
    pid: "t/target",
    cardinality: "0..1",
})

const sourceDef = Attribute.makeAttrRef({
    name: "source",
    pid: "t/source",
    cardinality: "0..1",
    allowedAttributes: "t/target",
    allowedPlainNames: ["plain"],
})

const comboDef = Attribute.makeCombination({
    name: "combo",
    pid: "t/combo",
    cardinality: "0..1",
    allowedAttributesInCombination: [innerDef],
})

const unionDef = Attribute.makeUnion({
    name: "kind",
    pid: "t/kind",
    cardinality: "0..1",
    allowedAttributesInUnion: [nameDef, activeDef],
})

const vocabDef = Attribute.makeVocabulary({
    name: "vocab",
    pid: "t/vocab",
    cardinality: "0..1",
    importVocabulary: "v/vocab",
    SPARQLCheck: "ASK { ?x ?y ?z }",
})

const allAttrDefs: AnyAttributeDef[] = [
    innerDef,
    nameDef,
    activeDef,
    tagsDef,
    rangeDef,
    noteDef,
    relatedDef,
    targetDef,
    sourceDef,
    comboDef,
    unionDef,
    vocabDef,
]

function graphOf(records: CompleteFDORecord[]): PublishedFDOGraph {
    const graph = new PublishedFDOGraph()
    for (const record of records) graph.addRecord(record)
    return graph
}

function recordOf(def: AnyAttributeDef): CompleteFDORecord {
    return converter.attributeToRecord(def)
}

function recordToAttribute(
    def: AnyAttributeDef,
    graph: PublishedFDOGraph,
): AnyAttributeDef {
    return converter.recordToAttribute(recordOf(def), graph)
}

describe("DefaultRecordConverter", () => {
    it("recognizes attribute definition records", () => {
        for (const def of allAttrDefs) {
            expect(converter.isAttributeDefRecord(recordOf(def))).toBe(true)
            expect(converter.isProfileDefRecord(recordOf(def))).toBe(false)
        }
    })

    it("recognizes profile definition records", () => {
        const profileRecord = converter.profileToRecord(
            Profile.make({
                pid: "p/test",
                name: "Test Profile",
                attributes: [nameDef],
            }),
        )
        expect(converter.isProfileDefRecord(profileRecord)).toBe(true)
        expect(converter.isAttributeDefRecord(profileRecord)).toBe(false)
    })

    it("round-trips every attribute definition type through a record", () => {
        const graph = graphOf(allAttrDefs.map(recordOf))
        for (const def of allAttrDefs) {
            const back = recordToAttribute(def, graph)
            expect(back.pid).toBe(def.pid)
            expect(back.defType).toBe(def.defType)
            expect(back.name).toBe(def.name)
            expect(back.cardinality).toBe(def.cardinality)
            expect(back.description).toEqual(def.description)
        }
    })

    it("keeps syntax-specific fields on the round trip", () => {
        const graph = graphOf([recordOf(tagsDef), recordOf(rangeDef)])
        const tags = recordToAttribute(tagsDef, graph)
        expect(converter.attributeToRecord(tags).toJSON()).toEqual(
            recordOf(tagsDef).toJSON(),
        )
        const range = recordToAttribute(rangeDef, graph)
        expect(converter.attributeToRecord(range).toJSON()).toEqual(
            recordOf(rangeDef).toJSON(),
        )
    })

    it("resolves union members through the graph", () => {
        const graph = graphOf([
            recordOf(unionDef),
            recordOf(nameDef),
            recordOf(activeDef),
        ])
        const back = recordToAttribute(unionDef, graph)
        expect(
            converter
                .attributeToRecord(back)
                .get(AllowedAttributeInUnionAttribute),
        ).toEqual(["t/name", "t/active"])
    })

    it("resolves combination members through the graph", () => {
        const graph = graphOf([recordOf(comboDef), recordOf(innerDef)])
        const back = recordToAttribute(comboDef, graph)
        expect(
            toArray(
                converter
                    .attributeToRecord(back)
                    .get(AllowedAttributeInCombinationAttribute),
            ),
        ).toEqual(["t/inner"])
    })

    it("keeps attrRef and profileRef constraints on the round trip", () => {
        const graph = graphOf([recordOf(sourceDef), recordOf(relatedDef)])
        const source = recordToAttribute(sourceDef, graph)
        expect(converter.attributeToRecord(source).toJSON()).toEqual(
            recordOf(sourceDef).toJSON(),
        )
        const related = recordToAttribute(relatedDef, graph)
        expect(converter.attributeToRecord(related).toJSON()).toEqual(
            recordOf(relatedDef).toJSON(),
        )
    })

    it("keeps vocabulary fields on the round trip", () => {
        const graph = graphOf([recordOf(vocabDef)])
        const back = recordToAttribute(vocabDef, graph)
        const record = converter.attributeToRecord(back)
        expect(record.get(ImportVocabularyAttribute)).toBe("v/vocab")
        expect(record.get(SPARQLCheckAttribute)).toBe("ASK { ?x ?y ?z }")
    })

    it("round-trips a profile through a record", () => {
        const profile = Profile.make({
            pid: "p/test",
            name: "Test Profile",
            description: ["a", "b"],
            denyAdditionalAttributes: true,
            attributes: [nameDef, activeDef, tagsDef],
        })
        const profileRecord = converter.profileToRecord(profile)
        const graph = graphOf([
            profileRecord,
            recordOf(nameDef),
            recordOf(activeDef),
            recordOf(tagsDef),
        ])
        const back = converter.recordToProfile(profileRecord, graph)
        expect(back.pid).toBe(profile.pid)
        expect(back.name).toEqual(profile.name)
        expect(back.description).toEqual(profile.description)
        expect(back.denyAdditionalAttributes).toBe(true)
        expect(back.attributes.map((a) => a.pid)).toEqual([
            "t/name",
            "t/active",
            "t/tags",
        ])
    })

    it("applies refined cardinalities from profile attributes", () => {
        const profileRecord = DefaultFDORecord.create("p/refined")
        profileRecord.set(TypeAttribute, "0.FDO/Profile")
        profileRecord.set(DataAttribute, "self")
        profileRecord.set(ProfileAttribute, "0.FDO/ProfileDef")
        profileRecord.set(AttributeAttribute, {
            FDO_basic_attribute: nameDef.pid,
            FDO_cardinality: "0..*",
        })
        const graph = graphOf([recordOf(nameDef)])
        const profile = converter.recordToProfile(profileRecord, graph)
        expect(profile.attributes).toHaveLength(1)
        expect(profile.attributes[0]?.pid).toBe("t/name")
        expect(profile.attributes[0]?.cardinality).toBe("0..*")
    })

    it("throws for records that are not profile definitions", () => {
        const graph = graphOf([])
        expect(() =>
            converter.recordToProfile(recordOf(nameDef), graph),
        ).toThrow(/fails the RecordConverter\.isProfileDefRecord test/)
    })

    it("throws for records that are not attribute definitions", () => {
        const profileRecord = converter.profileToRecord(
            Profile.make({
                pid: "p/test",
                name: "Test Profile",
                attributes: [],
            }),
        )
        const graph = graphOf([profileRecord])
        expect(() => converter.recordToAttribute(profileRecord, graph)).toThrow(
            /fails the RecordConverter\.isAttributeDefRecord test/,
        )
    })

    it("throws when a referenced member is not part of the graph", () => {
        const graph = graphOf([recordOf(unionDef)])
        expect(() => recordToAttribute(unionDef, graph)).toThrow(
            /is not part of the given validation graph/,
        )
    })

    it("throws for circular definitions", () => {
        const selfRecord = recordOf(
            Attribute.makeUnion({
                name: "self",
                pid: "t/self",
                cardinality: "0..1",
                allowedAttributesInUnion: [],
            }),
        )
        selfRecord.set(AllowedAttributeInUnionAttribute, "t/self")
        const graph = graphOf([selfRecord])
        expect(() => converter.recordToAttribute(selfRecord, graph)).toThrow(
            /its definition is circular/,
        )
    })

    it("throws when the record has no PID", () => {
        const record = DefaultFDORecord.create()
        record.set(TypeAttribute, "0.FDO/Profile")
        record.set(DataAttribute, "self")
        record.set(ProfileAttribute, "0.FDO/ProfileDef")
        record.set(NameAttribute, "Nameless")
        const graph = graphOf([])
        expect(() => converter.recordToProfile(record, graph)).toThrow(
            /has no PID/,
        )
    })
})
