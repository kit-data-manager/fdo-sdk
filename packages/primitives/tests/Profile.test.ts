import { describe, it, expect } from "vitest"
import { Attribute, Profile, reference } from "../src/index.js"
import {
    DataAsAttrRef,
    DataAsSelfAttribute,
    DataAttribute,
    MetadataAttribute,
    ProfileAttribute,
    TypeAttribute,
} from "../src/type-system/attributes.js"
import { RootProfile } from "../src/type-system/profiles.js"

describe("Attribute factories", () => {
    it("makeSyntax creates a syntax attribute definition", () => {
        const attr = Attribute.makeSyntax({
            name: "title",
            pid: "TEST/title",
            cardinality: "1..1",
            primitiveDataType: "string",
        })
        expect(attr.defType).toBe("syntax")
        expect(attr.pid).toBe("TEST/title")
        expect(attr.name).toBe("title")
        expect(attr.cardinality).toBe("1..1")
    })

    it("makeAttrRef creates an attribute reference definition", () => {
        const attr = Attribute.makeAttrRef({
            name: "related",
            pid: "TEST/related",
            cardinality: "0..*",
        })
        expect(attr.defType).toBe("attrRef")
    })

    it("makeProfileRef creates a profile reference definition", () => {
        const attr = Attribute.makeProfileRef({
            name: "conformsTo",
            pid: "TEST/conformsTo",
            cardinality: "0..*",
            allowedProfiles: "0.FDO/ProfileDef",
        })
        expect(attr.defType).toBe("profileRef")
        expect(attr.allowedProfiles).toBe("0.FDO/ProfileDef")
    })

    it("profileRef attributes allow reference markers in their value type", () => {
        const attr = Attribute.makeProfileRef({
            name: "conformsTo",
            pid: "TEST/conformsTo",
            cardinality: "0..*",
        })
        const value: (typeof attr)["~type"] = reference("LOCAL/target")
        expect(value.mark).toBe("reference")
    })

    it("makeVocabulary creates a vocabulary reference definition", () => {
        const attr = Attribute.makeVocabulary({
            name: "species",
            pid: "TEST/species",
            cardinality: "0..1",
            importVocabulary: "0.VOCAB/species",
        })
        expect(attr.defType).toBe("vocabulary")
        expect(attr.importVocabulary).toBe("0.VOCAB/species")
    })

    it("makeCombination creates a combination definition", () => {
        const left = Attribute.makeSyntax({
            name: "left",
            pid: "TEST/left",
            cardinality: "1..1",
            primitiveDataType: "number",
        })
        const right = Attribute.makeSyntax({
            name: "right",
            pid: "TEST/right",
            cardinality: "1..1",
            primitiveDataType: "number",
        })
        const combo = Attribute.makeCombination({
            name: "coordinates",
            pid: "TEST/coordinates",
            cardinality: "1..1",
            allowedAttributesInCombination: [left, right],
        })
        expect(combo.defType).toBe("combination")
        expect(combo.allowedAttributesInCombination).toEqual([left, right])
    })

    it("makeUnion creates a union definition", () => {
        const union = Attribute.makeUnion({
            name: "data",
            pid: "TEST/data",
            cardinality: "1..1",
            allowedAttributesInUnion: [DataAsSelfAttribute, DataAsAttrRef],
        })
        expect(union.defType).toBe("union")
        expect(union.allowedAttributesInUnion).toEqual([
            DataAsSelfAttribute,
            DataAsAttrRef,
        ])
    })

    it("makeRefined adjusts the cardinality whilst keeping the other properties", () => {
        const base = Attribute.makeSyntax({
            name: "title",
            pid: "TEST/title",
            cardinality: "0..*",
            primitiveDataType: "string",
        })
        const refined = Attribute.makeRefined(base, "1..1")
        expect(refined.cardinality).toBe("1..1")
        expect(refined.pid).toBe("TEST/title")
        expect(refined.name).toBe("title")
        expect(refined.defType).toBe("syntax")
    })

    it("syntax definitions narrow the value type through the whitelist", () => {
        const selfAttr = Attribute.makeSyntax({
            name: "asSelf",
            pid: "TEST/asSelf",
            cardinality: "0..1",
            primitiveDataType: "string",
            whitelist: "self",
        })
        const value: (typeof selfAttr)["~type"] = "self"
        expect(value).toBe("self")
    })
})

describe("Profile", () => {
    it("make keeps the passed definition unchanged", () => {
        const profile = Profile.make({ pid: "profile/pid", attributes: [] })
        expect(profile).toEqual({ pid: "profile/pid", attributes: [] })
    })

    it("carries the attribute definitions it was created with", () => {
        const titleAttr = Attribute.makeSyntax({
            name: "title",
            pid: "TEST/title",
            cardinality: "1..1",
            primitiveDataType: "string",
        })
        const profile = Profile.make({
            pid: "profile/title",
            name: "Title Profile",
            description: "A profile with a single title attribute",
            attributes: [titleAttr],
        })
        expect(profile.pid).toBe("profile/title")
        expect(profile.name).toBe("Title Profile")
        expect(profile.attributes).toEqual([titleAttr])
    })
})

describe("standard type-system attributes and the root profile", () => {
    it("defines the FDO type, profile, metadata and data attributes", () => {
        expect(TypeAttribute.pid).toBe("0.FDO/Type")
        expect(TypeAttribute.name).toBe("FDO_type")
        expect(TypeAttribute.defType).toBe("attrRef")

        expect(ProfileAttribute.pid).toBe("0.FDO/Profile")
        expect(ProfileAttribute.name).toBe("FDO_profile")
        expect(ProfileAttribute.defType).toBe("profileRef")
        expect(ProfileAttribute.allowedProfiles).toBe("0.FDO/ProfileDef")

        expect(MetadataAttribute.pid).toBe("0.FDO/Metadata")
        expect(MetadataAttribute.name).toBe("FDO_metadata")

        expect(DataAttribute.pid).toBe("0.FDO/Data")
        expect(DataAttribute.name).toBe("FDO_data")
        expect(DataAttribute.defType).toBe("union")
        expect(DataAttribute.allowedAttributesInUnion).toEqual([
            DataAsSelfAttribute,
            DataAsAttrRef,
        ])
    })

    it("defines a root profile that every FDO must conform to", () => {
        expect(RootProfile.pid).toBe("0.FDO/Root")
        expect(RootProfile.name).toBe("FDO_root_profile")
        expect(RootProfile.attributes).toEqual([
            TypeAttribute,
            ProfileAttribute,
            DataAttribute,
        ])
    })
})
