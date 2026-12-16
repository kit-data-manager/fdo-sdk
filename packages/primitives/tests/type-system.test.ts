import { describe, expect, expectTypeOf, it } from "vitest"
import type { AttributeType } from "../src/index.js"
import {
    AttributeAttribute,
    BasicAttribute,
    CardinalityAttribute,
    DataAsAttrRef,
    DataAsSelfAttribute,
    DataAttribute,
    DenyAdditionalAttributesAttribute,
    DescriptionAttribute,
    ExtendsAttribute,
    MetadataAttribute,
    NameAttribute,
    PrimitiveDataTypeAttribute,
    Profile,
    ProfileAttribute,
    ProfileDefProfile,
    RefinedAttribute,
    RootProfile,
    TypeAttribute,
    ValidationStrategyForCombinationAttribute,
    VocabularyFormatAttribute,
} from "../src/index.js"

type AttributeNames<A extends readonly unknown[]> =
    A extends readonly (infer E)[]
        ? E extends { name: infer N }
            ? N
            : never
        : never

type CombinationType = {
    FDO_cardinality: string
    FDO_basic_attribute: string
} & Record<string, AttributeType | AttributeType[]>

describe("type-system attributes", () => {
    it("TypeAttribute is an attrRef with a string value type", () => {
        expectTypeOf<(typeof TypeAttribute)["~type"]>().toEqualTypeOf<string>()
        expectTypeOf<
            (typeof TypeAttribute)["name"]
        >().toEqualTypeOf<"FDO_type">()
        expectTypeOf<
            (typeof TypeAttribute)["cardinality"]
        >().toEqualTypeOf<"1..*">()
        expectTypeOf<
            (typeof TypeAttribute)["defType"]
        >().toEqualTypeOf<"attrRef">()
    })

    it("ProfileAttribute is a profileRef for the ProfileDef profile", () => {
        expectTypeOf<
            (typeof ProfileAttribute)["~type"]
        >().toEqualTypeOf<string>()
        expectTypeOf<
            (typeof ProfileAttribute)["name"]
        >().toEqualTypeOf<"FDO_profile">()
        expectTypeOf<
            (typeof ProfileAttribute)["cardinality"]
        >().toEqualTypeOf<"1..*">()
        // allowedProfiles is not literal-typed in AttributeDefProfileRef
        expectTypeOf<
            (typeof ProfileAttribute)["allowedProfiles"]
        >().toEqualTypeOf<string | string[] | undefined>()
        expect(ProfileAttribute.allowedProfiles).toBe("0.FDO/ProfileDef")
    })

    it("MetadataAttribute is an attrRef with 0..* cardinality", () => {
        expectTypeOf<
            (typeof MetadataAttribute)["~type"]
        >().toEqualTypeOf<string>()
        expectTypeOf<
            (typeof MetadataAttribute)["name"]
        >().toEqualTypeOf<"FDO_metadata">()
        expectTypeOf<
            (typeof MetadataAttribute)["cardinality"]
        >().toEqualTypeOf<"0..*">()
    })

    it("DataAsSelfAttribute narrows its value type to the whitelist", () => {
        expectTypeOf<
            (typeof DataAsSelfAttribute)["~type"]
        >().toEqualTypeOf<"self">()
        expectTypeOf<(typeof DataAsSelfAttribute)["whitelist"]>().toEqualTypeOf<
            "self" | undefined
        >()
        expectTypeOf<
            (typeof DataAsSelfAttribute)["primitiveDataType"]
        >().toEqualTypeOf<"string">()
        expectTypeOf<
            (typeof DataAsSelfAttribute)["name"]
        >().toEqualTypeOf<"FDO_data_as_self">()
        expectTypeOf<
            (typeof DataAsSelfAttribute)["cardinality"]
        >().toEqualTypeOf<"0..1">()
    })

    it("DataAsAttrRef is an attrRef with a string value type", () => {
        expectTypeOf<(typeof DataAsAttrRef)["~type"]>().toEqualTypeOf<string>()
        expectTypeOf<
            (typeof DataAsAttrRef)["name"]
        >().toEqualTypeOf<"FDO_data_as_attr_ref">()
        expectTypeOf<
            (typeof DataAsAttrRef)["cardinality"]
        >().toEqualTypeOf<"0..*">()
    })

    it("DataAttribute is the union of self and attr-ref data", () => {
        expectTypeOf<(typeof DataAttribute)["~type"]>().toEqualTypeOf<string>()
        expectTypeOf<(typeof DataAttribute)["~type"]>().toEqualTypeOf<
            | (typeof DataAsSelfAttribute)["~type"]
            | (typeof DataAsAttrRef)["~type"]
        >()
        expectTypeOf<
            (typeof DataAttribute)["name"]
        >().toEqualTypeOf<"FDO_data">()
        expectTypeOf<
            (typeof DataAttribute)["cardinality"]
        >().toEqualTypeOf<"1..*">()
        expectTypeOf<
            (typeof DataAttribute)["defType"]
        >().toEqualTypeOf<"union">()
    })

    it("keeps literal names and cardinalities on the syntax semantics attributes", () => {
        expectTypeOf<(typeof NameAttribute)["~type"]>().toEqualTypeOf<string>()
        expectTypeOf<
            (typeof NameAttribute)["name"]
        >().toEqualTypeOf<"FDO_resource_name">()
        expectTypeOf<
            (typeof NameAttribute)["cardinality"]
        >().toEqualTypeOf<"1..*">()

        expectTypeOf<
            (typeof DescriptionAttribute)["name"]
        >().toEqualTypeOf<"FDO_resource_description">()
        expectTypeOf<
            (typeof DescriptionAttribute)["cardinality"]
        >().toEqualTypeOf<"0..*">()

        expectTypeOf<
            (typeof CardinalityAttribute)["name"]
        >().toEqualTypeOf<"FDO_cardinality">()
        expectTypeOf<
            (typeof CardinalityAttribute)["cardinality"]
        >().toEqualTypeOf<"1..1">()
    })

    it("an array whitelist narrows ~type to its literal elements", () => {
        expectTypeOf<
            (typeof PrimitiveDataTypeAttribute)["~type"]
        >().toEqualTypeOf<"string" | "number" | "integer" | "boolean">()
        expectTypeOf<
            (typeof PrimitiveDataTypeAttribute)["whitelist"]
        >().toEqualTypeOf<
            readonly ["string", "number", "integer", "boolean"] | undefined
        >()
        expectTypeOf<
            (typeof PrimitiveDataTypeAttribute)["name"]
        >().toEqualTypeOf<"FDO_primitive_data_type">()
        expectTypeOf<
            (typeof PrimitiveDataTypeAttribute)["cardinality"]
        >().toEqualTypeOf<"1..1">()
    })

    it("pins the value type of the other syntax attributes", () => {
        expectTypeOf<
            (typeof ValidationStrategyForCombinationAttribute)["~type"]
        >().toEqualTypeOf<"anyof" | "allof">()
        expectTypeOf<
            (typeof ValidationStrategyForCombinationAttribute)["whitelist"]
        >().toEqualTypeOf<readonly ["anyof", "allof"] | undefined>()

        expectTypeOf<
            (typeof DenyAdditionalAttributesAttribute)["~type"]
        >().toEqualTypeOf<boolean>()
        expectTypeOf<
            (typeof DenyAdditionalAttributesAttribute)["name"]
        >().toEqualTypeOf<"FDO_prohibition_of_additional_attributes">()
        expectTypeOf<
            (typeof DenyAdditionalAttributesAttribute)["cardinality"]
        >().toEqualTypeOf<"0..1">()

        expectTypeOf<
            (typeof VocabularyFormatAttribute)["~type"]
        >().toEqualTypeOf<
            "RDF/XML" | "TTL" | "N-Triples" | "N-Quads" | "JSON-LD"
        >()
        expectTypeOf<
            (typeof VocabularyFormatAttribute)["whitelist"]
        >().toEqualTypeOf<
            | readonly ["RDF/XML", "TTL", "N-Triples", "N-Quads", "JSON-LD"]
            | undefined
        >()
    })

    it("reference attributes carry their allowedProfiles restriction", () => {
        expectTypeOf<(typeof BasicAttribute)["~type"]>().toEqualTypeOf<string>()
        // allowedProfiles is widened to string | string[],
        // the set of allowed profiles is not tracked at the type level
        expectTypeOf<
            (typeof BasicAttribute)["allowedProfiles"]
        >().toEqualTypeOf<string | string[] | undefined>()
        expectTypeOf<
            (typeof BasicAttribute)["cardinality"]
        >().toEqualTypeOf<"0..*">()

        expectTypeOf<
            (typeof ExtendsAttribute)["allowedProfiles"]
        >().toEqualTypeOf<string | string[] | undefined>()
        expectTypeOf<
            (typeof ExtendsAttribute)["cardinality"]
        >().toEqualTypeOf<"0..*">()
        expect(ExtendsAttribute.allowedProfiles).toBe("0.FDO/ProfileDef")
    })

    it("RefinedAttribute maps the combined attributes into an object value type", () => {
        expectTypeOf<
            (typeof RefinedAttribute)["~type"]
        >().toEqualTypeOf<CombinationType>()
        expectTypeOf<(typeof RefinedAttribute)["~type"]>().toMatchTypeOf<{
            FDO_cardinality: string
        }>()
        expectTypeOf<
            (typeof RefinedAttribute)["name"]
        >().toEqualTypeOf<"FDO_refined_attribute">()
        expectTypeOf<
            (typeof RefinedAttribute)["cardinality"]
        >().toEqualTypeOf<"0..*">()
        expectTypeOf<
            (typeof RefinedAttribute)["defType"]
        >().toEqualTypeOf<"combination">()
    })

    it("AttributeAttribute is the union of a reference and a refined attribute", () => {
        expectTypeOf<(typeof AttributeAttribute)["~type"]>().toEqualTypeOf<
            string | (typeof RefinedAttribute)["~type"]
        >()
        expectTypeOf<
            (typeof AttributeAttribute)["name"]
        >().toEqualTypeOf<"FDO_attribute">()
        expectTypeOf<
            (typeof AttributeAttribute)["cardinality"]
        >().toEqualTypeOf<"0..*">()
        expectTypeOf<
            (typeof AttributeAttribute)["defType"]
        >().toEqualTypeOf<"union">()
    })
})

describe("type-system profiles", () => {
    it("RootProfile carries the three root attributes without widening names", () => {
        expectTypeOf<
            AttributeNames<(typeof RootProfile)["attributes"]>
        >().toEqualTypeOf<"FDO_type" | "FDO_profile" | "FDO_data">()
        expectTypeOf<
            AttributeNames<(typeof RootProfile)["attributes"]>
        >().not.toEqualTypeOf<string>()
        expectTypeOf<
            (typeof RootProfile)["attributes"][number]["~type"]
        >().toEqualTypeOf<string>()
        expectTypeOf<
            Extract<
                (typeof RootProfile)["attributes"][number],
                { name: "FDO_type" }
            >
        >().toEqualTypeOf<typeof TypeAttribute>()
        expectTypeOf<
            Extract<
                (typeof RootProfile)["attributes"][number],
                { name: "FDO_profile" }
            >
        >().toEqualTypeOf<typeof ProfileAttribute>()
        expectTypeOf<
            Extract<
                (typeof RootProfile)["attributes"][number],
                { name: "FDO_data" }
            >
        >().toEqualTypeOf<typeof DataAttribute>()

        expect(RootProfile.pid).toBe("0.FDO/Root")
        expect(RootProfile.name).toBe("FDO_root_profile")
        expect(RootProfile.attributes).toEqual([
            TypeAttribute,
            ProfileAttribute,
            DataAttribute,
        ])
    })

    it("ProfileDefProfile extends RootProfile and keeps its own attributes", () => {
        expectTypeOf<
            AttributeNames<(typeof ProfileDefProfile)["attributes"]>
        >().toEqualTypeOf<
            | "FDO_type"
            | "FDO_profile"
            | "FDO_data"
            | "FDO_resource_description"
            | "FDO_resource_name"
            | "FDO_prohibition_of_additional_attributes"
            | "FDO_extends_profile"
            | "FDO_attribute"
        >()
        expectTypeOf<
            AttributeNames<(typeof ProfileDefProfile)["attributes"]>
        >().not.toEqualTypeOf<string>()

        // own attributes and inherited attributes keep their value types
        expectTypeOf<
            (typeof ProfileDefProfile)["attributes"][number]["~type"]
        >().toEqualTypeOf<
            string | boolean | (typeof RefinedAttribute)["~type"]
        >()
        expectTypeOf<
            Extract<
                (typeof ProfileDefProfile)["attributes"][number],
                { name: "FDO_type" }
            >
        >().toEqualTypeOf<typeof TypeAttribute>()
        expectTypeOf<
            Extract<
                (typeof ProfileDefProfile)["attributes"][number],
                { name: "FDO_attribute" }
            >
        >().toEqualTypeOf<typeof AttributeAttribute>()

        // runtime: makeExtends flattens own attributes first, then parents
        expect(ProfileDefProfile.attributes).toEqual([
            DescriptionAttribute,
            NameAttribute,
            DenyAdditionalAttributesAttribute,
            ExtendsAttribute,
            AttributeAttribute,
            TypeAttribute,
            ProfileAttribute,
            DataAttribute,
        ])
    })

    it("makeExtends merges the parent attributes at the type level", () => {
        const parent = Profile.make({
            pid: "TEST/parent",
            attributes: [NameAttribute],
            name: "Parent",
        })
        const child = Profile.makeExtends(
            {
                pid: "TEST/child",
                attributes: [DenyAdditionalAttributesAttribute],
                name: "Child",
            },
            [parent],
        )

        expectTypeOf<
            AttributeNames<(typeof child)["attributes"]>
        >().toEqualTypeOf<
            "FDO_resource_name" | "FDO_prohibition_of_additional_attributes"
        >()
        expectTypeOf<
            AttributeNames<(typeof child)["attributes"]>
        >().not.toEqualTypeOf<string>()
        expectTypeOf<
            (typeof child)["attributes"][number]["~type"]
        >().toEqualTypeOf<string | boolean>()
        expectTypeOf<
            Extract<
                (typeof child)["attributes"][number],
                { name: "FDO_resource_name" }
            >
        >().toEqualTypeOf<typeof NameAttribute>()

        expect(child.attributes).toEqual([
            DenyAdditionalAttributesAttribute,
            NameAttribute,
        ])
    })

    it("narrow value types survive being placed in a profile", () => {
        const profile = Profile.make({
            pid: "TEST/self",
            attributes: [DataAsSelfAttribute],
            name: "Self profile",
        })

        expectTypeOf<
            (typeof profile)["attributes"][number]["name"]
        >().toEqualTypeOf<"FDO_data_as_self">()
        expectTypeOf<
            (typeof profile)["attributes"][number]["~type"]
        >().toEqualTypeOf<"self">()
    })
})
