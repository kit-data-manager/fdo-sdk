import { describe, expect, it } from "vitest"
import {
    Attribute,
    AttributeAttribute,
    DataAttribute,
    assertIsComplete,
    DefaultFDORecord,
    DefaultLocalFDORecord,
    LocalFDOGraph,
    NameAttribute,
    Profile,
    ProfileAttribute,
    ProfileDefProfile,
    TypeAttribute,
    type AnyAttributeDef,
    type CompleteFDORecord,
    type DefaultProfileDef,
    type LocalID,
    type PID,
} from "@fdo-sdk/primitives"
import { DefaultRecordConverter } from "@fdo-sdk/conversion"
import {
    CodeGenerator,
    DefaultCodeGenerator,
    generate,
    type FDO_SDK_CodeGenerator,
} from "../src/index.js"

const converter = new DefaultRecordConverter()

interface GeneratedCode {
    ATTRIBUTES: Record<PID, AnyAttributeDef>
    PROFILES: Record<PID, DefaultProfileDef>
}

function evaluate(code: string): GeneratedCode {
    const executable = code
        .replace(/^import .*$/m, "")
        .replace(/export const /g, "const ")
    const factory = new Function(
        "Attribute",
        "Profile",
        `${executable}\nreturn { ATTRIBUTES, PROFILES }`,
    )
    const result: GeneratedCode = factory(Attribute, Profile)
    return result
}

function addToGraph(graph: LocalFDOGraph, record: CompleteFDORecord): void {
    const localID: LocalID = `LOCAL/${record.PID}`
    const local = DefaultLocalFDORecord.createLocal(localID, record.PID)
    local.addRecord(record)
    graph.add(local)
}

function codeFor(
    attributes: readonly AnyAttributeDef[],
    profiles: readonly DefaultProfileDef[] = [],
): string {
    const graph = new LocalFDOGraph()
    for (const attribute of attributes) {
        addToGraph(graph, converter.attributeToRecord(attribute))
    }
    for (const profile of profiles) {
        addToGraph(graph, converter.profileToRecord(profile))
    }
    return new DefaultCodeGenerator().graphToCode(graph)
}

const nameAttribute = Attribute.makeSyntax({
    name: "name",
    pid: "test/name",
    description: "The name",
    cardinality: "1..1",
    primitiveDataType: "string",
    regex: "^[a-z]+$",
})

const tagsAttribute = Attribute.makeSyntax({
    name: "tags",
    pid: "test/tags",
    cardinality: "0..*",
    primitiveDataType: "string",
    whitelist: ["a", "b"],
    blacklist: "c",
    numericInterval: "[1, 10]",
})

const baseAttribute = Attribute.makeBase({
    name: "plain",
    pid: "test/plain",
    cardinality: "0..1",
    validationStrategyForCombination: "anyof",
})

const refAttribute = Attribute.makeProfileRef({
    name: "related",
    pid: "test/related",
    cardinality: "0..*",
    allowedProfiles: ["test/profile", "test/other"],
})

const attrRefAttribute = Attribute.makeAttrRef({
    name: "source",
    pid: "test/source",
    cardinality: "0..1",
    allowedAttributes: "test/name",
    allowedPlainNames: ["note"],
})

const combinationAttribute = Attribute.makeCombination({
    name: "combo",
    pid: "test/combo",
    cardinality: "0..1",
    allowedAttributesInCombination: [nameAttribute, tagsAttribute],
})

const unionAttribute = Attribute.makeUnion({
    name: "choice",
    pid: "test/choice",
    cardinality: "0..1",
    allowedAttributesInUnion: [nameAttribute, baseAttribute],
})

const vocabularyAttribute = Attribute.makeVocabulary({
    name: "term",
    pid: "test/term",
    cardinality: "0..1",
    importVocabulary: "test/vocabulary",
    SPARQLCheck: "ASK { $TERM a ?type }",
})

const allAttributes: AnyAttributeDef[] = [
    nameAttribute,
    tagsAttribute,
    baseAttribute,
    refAttribute,
    attrRefAttribute,
    combinationAttribute,
    unionAttribute,
    vocabularyAttribute,
]

const testProfile = Profile.make({
    pid: "test/profile",
    name: "Test Profile",
    description: ["A profile", "for testing"],
    extends: "test/other",
    denyAdditionalAttributes: true,
    attributes: [nameAttribute, tagsAttribute, combinationAttribute],
})

describe("DefaultCodeGenerator", () => {
    it("satisfies the interface and generates runnable code", () => {
        const generator: FDO_SDK_CodeGenerator = new DefaultCodeGenerator()
        const code = codeFor(allAttributes, [testProfile])

        expect(code).toContain(
            'import { Attribute, Profile } from "@fdo-sdk/primitives"',
        )

        const generated = evaluate(code)

        expect(Object.keys(generated.ATTRIBUTES).sort()).toEqual(
            allAttributes.map((attribute) => attribute.pid).sort(),
        )
        expect(Object.keys(generated.PROFILES)).toEqual([testProfile.pid])

        const syntax = generated.ATTRIBUTES[nameAttribute.pid]
        expect(syntax).toMatchObject({
            defType: "syntax",
            pid: "test/name",
            name: "name",
            description: "The name",
            cardinality: "1..1",
            primitiveDataType: "string",
            regex: "^[a-z]+$",
        })

        const syntaxWithConstraints = generated.ATTRIBUTES[tagsAttribute.pid]
        expect(syntaxWithConstraints).toMatchObject({
            whitelist: ["a", "b"],
            blacklist: "c",
            numericInterval: "[1, 10]",
        })

        expect(generated.ATTRIBUTES[baseAttribute.pid]).toMatchObject({
            defType: "base",
            validationStrategyForCombination: "anyof",
        })
        expect(generated.ATTRIBUTES[refAttribute.pid]).toMatchObject({
            defType: "profileRef",
            allowedProfiles: ["test/profile", "test/other"],
        })
        expect(generated.ATTRIBUTES[attrRefAttribute.pid]).toMatchObject({
            defType: "attrRef",
            allowedAttributes: "test/name",
            allowedPlainNames: "note",
        })
        expect(generated.ATTRIBUTES[vocabularyAttribute.pid]).toMatchObject({
            defType: "vocabulary",
            importVocabulary: "test/vocabulary",
            SPARQLCheck: "ASK { $TERM a ?type }",
        })

        const combination = generated.ATTRIBUTES[combinationAttribute.pid]
        expect(combination).toMatchObject({ defType: "combination" })
        if (combination?.defType === "combination") {
            expect(
                combination.allowedAttributesInCombination?.map(
                    (member) => member.pid,
                ),
            ).toEqual([nameAttribute.pid, tagsAttribute.pid])
        }

        const union = generated.ATTRIBUTES[unionAttribute.pid]
        expect(union).toMatchObject({ defType: "union" })
        if (union?.defType === "union") {
            expect(
                union.allowedAttributesInUnion?.map((member) => member.pid),
            ).toEqual([nameAttribute.pid, baseAttribute.pid])
        }

        const profile = generated.PROFILES[testProfile.pid]
        expect(profile).toMatchObject({
            pid: "test/profile",
            name: "Test Profile",
            description: ["A profile", "for testing"],
            extends: "test/other",
            denyAdditionalAttributes: true,
        })
        expect(profile?.attributes.map((attribute) => attribute.pid)).toEqual([
            nameAttribute.pid,
            tagsAttribute.pid,
            combinationAttribute.pid,
        ])
    })

    it("renders refined profile attributes with makeRefined", () => {
        const profileRecord = DefaultFDORecord.create("test/refined")
        profileRecord.set(TypeAttribute, "0.FDO/Profile")
        profileRecord.set(DataAttribute, "self")
        profileRecord.set(ProfileAttribute, ProfileDefProfile.pid)
        profileRecord.set(NameAttribute.pid, "Refined Profile")
        profileRecord.set(AttributeAttribute.pid, [
            nameAttribute.pid,
            {
                FDO_basic_attribute: tagsAttribute.pid,
                FDO_cardinality: "1..1",
            },
        ])
        assertIsComplete(profileRecord)

        const graph = new LocalFDOGraph()
        addToGraph(graph, converter.attributeToRecord(nameAttribute))
        addToGraph(graph, converter.attributeToRecord(tagsAttribute))
        addToGraph(graph, profileRecord)

        const code = new DefaultCodeGenerator().graphToCode(graph)
        expect(code).toContain("Attribute.makeRefined(")
        const profile = evaluate(code).PROFILES["test/refined"]
        expect(profile?.attributes[1]?.cardinality).toBe("1..1")
    })

    it("orders attribute declarations before their members", () => {
        const graph = new LocalFDOGraph()
        addToGraph(graph, converter.attributeToRecord(unionAttribute))
        addToGraph(graph, converter.attributeToRecord(nameAttribute))
        addToGraph(graph, converter.attributeToRecord(baseAttribute))

        const code = new DefaultCodeGenerator().graphToCode(graph)
        const nameDeclaration = code.indexOf(`name: "name"`)
        const unionDeclaration = code.indexOf(`name: "choice"`)
        expect(nameDeclaration).toBeGreaterThan(-1)
        expect(unionDeclaration).toBeGreaterThan(nameDeclaration)
    })

    it("only imports what is used", () => {
        const attributeOnly = codeFor([nameAttribute])
        expect(attributeOnly).toContain(
            'import { Attribute } from "@fdo-sdk/primitives"',
        )
        expect(attributeOnly).not.toContain("Profile")

        const emptyProfile = Profile.make({
            pid: "test/empty",
            name: "Empty",
            attributes: [],
        })
        const profileOnly = codeFor([], [emptyProfile])
        expect(profileOnly).toContain(
            'import { Profile } from "@fdo-sdk/primitives"',
        )
        expect(profileOnly).not.toContain("Attribute.make")
    })

    it("ignores records that are not attribute or profile definitions", () => {
        const graph = new LocalFDOGraph()
        addToGraph(graph, converter.attributeToRecord(nameAttribute))
        const plain = DefaultLocalFDORecord.createLocal(
            "LOCAL/plain",
            "test/plain-record",
        )
        plain.addRecord(converter.attributeToRecord(tagsAttribute))
        plain.set("0.FDO/Profile", "0.FDO/Plain")
        graph.add(plain)

        const code = new DefaultCodeGenerator().graphToCode(graph)
        const generated = evaluate(code)
        expect(Object.keys(generated.ATTRIBUTES)).toEqual([nameAttribute.pid])
        expect(Object.keys(generated.PROFILES)).toEqual([])
    })

    it("supports empty graphs", () => {
        const code = new DefaultCodeGenerator().graphToCode(new LocalFDOGraph())
        expect(evaluate(code)).toEqual({ ATTRIBUTES: {}, PROFILES: {} })
    })

    it("exposes convenience exports", () => {
        const graph = new LocalFDOGraph()
        addToGraph(graph, converter.attributeToRecord(nameAttribute))
        expect(new CodeGenerator().graphToCode(graph)).toBe(generate(graph))
    })
})
