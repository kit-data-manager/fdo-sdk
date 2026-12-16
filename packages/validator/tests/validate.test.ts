import { describe, expect, it } from "vitest"
import type {
    AnyAttributeDef,
    CompleteFDORecord,
    DefaultProfileDef,
    PID,
    ResolveAdapter,
} from "@fdo-sdk/primitives"
import {
    AllowedAttributeInCombinationAttribute,
    assertIsComplete,
    Attribute,
    DataAttribute,
    DefaultFDORecord,
    Profile,
    ProfileAttribute,
    ProfileDefProfile,
    PublishedFDOGraph,
    TypeAttribute,
} from "@fdo-sdk/primitives"
import { DefaultRecordConverter } from "@fdo-sdk/conversion"
import type {
    ValidationDiagnostic,
    ValidationGraphResolver,
} from "../src/index.js"
import {
    DefaultValidationGraphResolver,
    DefaultValidator,
    parseNumericInterval,
} from "../src/index.js"

const converter = new DefaultRecordConverter()

function codes(problems: ValidationDiagnostic[]): string[] {
    return problems.map((problem) => problem.code)
}

class InMemoryAdapter implements ResolveAdapter {
    readonly records = new Map<PID, CompleteFDORecord>()

    resolveRecord(pid: PID): Promise<CompleteFDORecord | undefined> {
        return Promise.resolve(this.records.get(pid))
    }

    add(...records: CompleteFDORecord[]): this {
        for (const record of records) this.records.set(record.PID, record)
        return this
    }
}

class StubGraphResolver implements ValidationGraphResolver {
    constructor(private readonly graph: PublishedFDOGraph) {}

    resolveValidationGraph(): Promise<PublishedFDOGraph> {
        return Promise.resolve(this.graph)
    }
}

const nameAttr = Attribute.makeSyntax({
    name: "name",
    pid: "test/name",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const teamAttr = Attribute.makeSyntax({
    name: "team",
    pid: "test/team",
    cardinality: "1..*",
    primitiveDataType: "string",
})

const ageAttr = Attribute.makeSyntax({
    name: "age",
    pid: "test/age",
    cardinality: "0..1",
    primitiveDataType: "integer",
})

const scoreAttr = Attribute.makeSyntax({
    name: "score",
    pid: "test/score",
    cardinality: "0..1",
    primitiveDataType: "number",
})

const activeAttr = Attribute.makeSyntax({
    name: "active",
    pid: "test/active",
    cardinality: "0..1",
    primitiveDataType: "boolean",
})

const tagsAttr = Attribute.makeSyntax({
    name: "tags",
    pid: "test/tags",
    cardinality: "0..*",
    primitiveDataType: "string",
})

const nicknameAttr = Attribute.makeSyntax({
    name: "nickname",
    pid: "test/nickname",
    cardinality: "0..1",
    primitiveDataType: "string",
    whitelist: ["alice", "bob"],
})

const selfAttr = Attribute.makeSyntax({
    name: "self",
    pid: "test/self",
    cardinality: "0..1",
    primitiveDataType: "string",
    whitelist: "self",
})

const secretAttr = Attribute.makeSyntax({
    name: "secret",
    pid: "test/secret",
    cardinality: "0..1",
    primitiveDataType: "string",
    blacklist: "forbidden",
})

const codeAttr = Attribute.makeSyntax({
    name: "code",
    pid: "test/code",
    cardinality: "0..1",
    primitiveDataType: "string",
    regex: "^[A-Z]+$",
})

const shortAttr = Attribute.makeSyntax({
    name: "short",
    pid: "test/short",
    cardinality: "0..1",
    primitiveDataType: "string",
    numericInterval: "[1, 3]",
})

const rangeAttr = Attribute.makeSyntax({
    name: "range",
    pid: "test/range",
    cardinality: "0..1",
    primitiveDataType: "number",
    numericInterval: "(10, 20)",
})

const rawAttr = Attribute.makeSyntax({
    name: "raw",
    pid: "test/raw",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const relatedAttr = Attribute.makeProfileRef({
    name: "related",
    pid: "test/related",
    cardinality: "0..*",
    allowedProfiles: ["profile/a", "profile/b", "p/plain", "profile/test"],
})

const singleRefAttr = Attribute.makeProfileRef({
    name: "singleRef",
    pid: "test/singleRef",
    cardinality: "0..1",
    allowedProfiles: "profile/a",
})

const freeRefAttr = Attribute.makeProfileRef({
    name: "freeRef",
    pid: "test/freeRef",
    cardinality: "0..1",
})

const sourceAttr = Attribute.makeAttrRef({
    name: "source",
    pid: "test/source",
    cardinality: "0..1",
    allowedAttributes: "test/target",
})

const targetAttr = Attribute.makeAttrRef({
    name: "target",
    pid: "test/target",
    cardinality: "0..1",
})

const innerAttr = Attribute.makeSyntax({
    name: "inner",
    pid: "c/inner",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const comboAttr = Attribute.makeCombination({
    name: "combo",
    pid: "test/combo",
    cardinality: "0..1",
    allowedAttributesInCombination: [innerAttr],
})

const nestedTeamComboAttr = Attribute.makeCombination({
    name: "comboWithTeam",
    pid: "test/comboWithTeam",
    cardinality: "0..1",
    allowedAttributesInCombination: [teamAttr],
})

const comboEmptyAttr = Attribute.makeCombination({
    name: "comboEmpty",
    pid: "test/comboEmpty",
    cardinality: "0..1",
})

const comboEmptyArrayAttr = Attribute.makeCombination({
    name: "comboEmptyArray",
    pid: "test/comboEmptyArray",
    cardinality: "0..1",
    allowedAttributesInCombination: [],
})

const unionAttr = Attribute.makeUnion({
    name: "kind",
    pid: "test/kind",
    cardinality: "0..1",
    allowedAttributesInUnion: [nameAttr, activeAttr],
})

const unionEmptyAttr = Attribute.makeUnion({
    name: "kindEmpty",
    pid: "test/kindEmpty",
    cardinality: "0..1",
})

const unionEmptyArrayAttr = Attribute.makeUnion({
    name: "kindEmptyArray",
    pid: "test/kindEmptyArray",
    cardinality: "0..1",
    allowedAttributesInUnion: [],
})

const vocabAttr = Attribute.makeVocabulary({
    name: "vocab",
    pid: "test/vocab",
    cardinality: "0..1",
    importVocabulary: "some/vocab",
})

const baseAttr = Attribute.makeBase({
    name: "note",
    pid: "test/note",
    cardinality: "0..1",
})

const extraAttr = Attribute.makeBase({
    name: "extra",
    pid: "test/extra",
    cardinality: "0..1",
})

const profile = Profile.make({
    pid: "profile/test",
    name: "Test Profile",
    attributes: [
        nameAttr,
        teamAttr,
        ageAttr,
        scoreAttr,
        activeAttr,
        tagsAttr,
        nicknameAttr,
        selfAttr,
        secretAttr,
        codeAttr,
        shortAttr,
        rangeAttr,
        rawAttr,
        relatedAttr,
        singleRefAttr,
        freeRefAttr,
        sourceAttr,
        targetAttr,
        comboAttr,
        comboEmptyAttr,
        comboEmptyArrayAttr,
        nestedTeamComboAttr,
        unionAttr,
        unionEmptyAttr,
        unionEmptyArrayAttr,
        vocabAttr,
        baseAttr,
    ],
})

const strictProfile = Profile.make({
    pid: "profile/strict",
    name: "Strict Profile",
    attributes: [nameAttr],
    denyAdditionalAttributes: true,
})

const profileA = Profile.make({
    pid: "profile/a",
    name: "Profile A",
    attributes: [],
})

const profileB = Profile.make({
    pid: "profile/b",
    name: "Profile B",
    attributes: [],
})

const scopedProfile = Profile.make({
    pid: "profile/scoped",
    name: "Scoped Profile",
    attributes: [nameAttr, teamAttr],
})

const nestedUnionAttr = Attribute.makeUnion({
    name: "nestedKind",
    pid: "es/nestedKind",
    cardinality: "0..1",
    allowedAttributesInUnion: [unionAttr, comboAttr],
})

const comboOfCombosAttr = Attribute.makeCombination({
    name: "comboOfCombos",
    pid: "es/comboOfCombos",
    cardinality: "0..1",
    allowedAttributesInCombination: [comboAttr, nestedTeamComboAttr],
})

const comboWithUnionAttr = Attribute.makeCombination({
    name: "comboWithUnion",
    pid: "es/comboWithUnion",
    cardinality: "0..1",
    allowedAttributesInCombination: [unionAttr],
})

const comboWithRefAttr = Attribute.makeCombination({
    name: "comboWithRef",
    pid: "es/comboWithRef",
    cardinality: "0..1",
    allowedAttributesInCombination: [sourceAttr],
})

const constrainedUnionAttr = Attribute.makeUnion({
    name: "constrainedKind",
    pid: "es/constrainedKind",
    cardinality: "0..1",
    allowedAttributesInUnion: [nicknameAttr, activeAttr],
})

const intervalUnionAttr = Attribute.makeUnion({
    name: "intervalKind",
    pid: "es/intervalKind",
    cardinality: "0..1",
    allowedAttributesInUnion: [rangeAttr, activeAttr],
})

const vocabUnionAttr = Attribute.makeUnion({
    name: "vocabKind",
    pid: "es/vocabKind",
    cardinality: "0..1",
    allowedAttributesInUnion: [vocabAttr, activeAttr],
})

const esotericProfile = Profile.make({
    pid: "profile/esoteric",
    name: "Esoteric Profile",
    attributes: [
        nestedUnionAttr,
        comboOfCombosAttr,
        comboWithUnionAttr,
        comboWithRefAttr,
        constrainedUnionAttr,
        intervalUnionAttr,
        vocabUnionAttr,
        targetAttr,
        nameAttr,
        teamAttr,
    ],
})

// All attribute definitions a test may need to resolve. Registered in the
// adapter as definition records so the validation graph can fetch them.
const ALL_ATTRIBUTE_DEFS: AnyAttributeDef[] = [
    nameAttr,
    teamAttr,
    ageAttr,
    scoreAttr,
    activeAttr,
    tagsAttr,
    nicknameAttr,
    selfAttr,
    secretAttr,
    codeAttr,
    shortAttr,
    rangeAttr,
    rawAttr,
    relatedAttr,
    singleRefAttr,
    freeRefAttr,
    sourceAttr,
    targetAttr,
    innerAttr,
    comboAttr,
    nestedTeamComboAttr,
    comboEmptyAttr,
    comboEmptyArrayAttr,
    unionAttr,
    unionEmptyAttr,
    unionEmptyArrayAttr,
    vocabAttr,
    baseAttr,
    extraAttr,
    nestedUnionAttr,
    comboOfCombosAttr,
    comboWithUnionAttr,
    comboWithRefAttr,
    constrainedUnionAttr,
    intervalUnionAttr,
    vocabUnionAttr,
]

const ALL_PROFILES = [profile, strictProfile, profileA, profileB]

function validatorWith(
    defs: AnyAttributeDef[] = ALL_ATTRIBUTE_DEFS,
    profiles: DefaultProfileDef[] = ALL_PROFILES,
    extras: CompleteFDORecord[] = [],
): { validator: DefaultValidator; adapter: InMemoryAdapter } {
    const adapter = new InMemoryAdapter()
    for (const def of defs) {
        adapter.add(converter.attributeToRecord(def))
    }
    for (const p of profiles) {
        adapter.add(converter.profileToRecord(p))
    }
    // A resolvable record that is neither a profile nor an attribute
    // definition, referenced by relatedAttr.allowedProfiles
    adapter.add(plainRecord("p/plain", "0.FDO/Profile"))
    adapter.add(...extras)
    return { validator: new DefaultValidator(adapter), adapter }
}

function targetRecord(
    pid: PID,
    profilePids: string | string[] = profile.pid,
): CompleteFDORecord {
    const record = new DefaultFDORecord(pid)
    record.set(TypeAttribute, "0.FDO/Record")
    record.set(DataAttribute, "self")
    record.set(ProfileAttribute, profilePids)
    assertIsComplete(record)
    return record
}

function plainRecord(
    pid: PID,
    profilePid: PID = "0.FDO/Profile",
): CompleteFDORecord {
    const record = new DefaultFDORecord(pid)
    record.set(TypeAttribute, "0.FDO/Record")
    record.set(DataAttribute, "self")
    record.set(ProfileAttribute, profilePid)
    assertIsComplete(record)
    return record
}

describe("DefaultValidator", () => {
    it("returns no problems for a valid record", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/valid")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(ageAttr, 30)
        record.set(scoreAttr, 9.5)
        record.set(activeAttr, true)
        record.set(tagsAttr, ["a", "b"])
        record.set(nicknameAttr, "alice")
        record.set(selfAttr, "self")
        record.set(secretAttr, "ok")
        record.set(codeAttr, "ABC")
        record.set(shortAttr, "ab")
        record.set(rangeAttr, 15)
        record.set(rawAttr, "raw")
        record.set(relatedAttr, "profile/a")
        record.set(singleRefAttr, "profile/a")
        record.set(freeRefAttr, "profile/anything")
        record.set(targetAttr, "test/target")
        record.set(sourceAttr, "test/target")
        record.set(comboAttr, { inner: "x" })
        record.set(comboEmptyAttr, { anything: 1 })
        record.set(comboEmptyArrayAttr, { anything: 1 })
        record.set(unionAttr, "alice")
        record.set(vocabAttr, "term")
        record.set(baseAttr, "note")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("errors when the record declares no profile", async () => {
        const { validator, adapter } = validatorWith([nameAttr])
        // A resolvable fixture that has no 0.FDO/Profile value, which the
        // CompleteFDORecord type cannot express (AGENTS.md test-double rule).
        const record = new DefaultFDORecord("t/noprofile")
        record.set(TypeAttribute, "0.FDO/Record")
        record.set(DataAttribute, "self")
        adapter.add(record as unknown as CompleteFDORecord)
        expect(await validator.validate(record)).toEqual([
            {
                severity: "error",
                code: "missing-profile",
                attribute: ProfileAttribute.pid,
                message:
                    "record does not declare a profile PID (0.FDO/Profile); profile conformance is mandatory",
            },
        ])
    })

    it("still validates attributes when no profile is declared", async () => {
        const { validator, adapter } = validatorWith([nameAttr])
        const record = new DefaultFDORecord("t/noprofile")
        record.set(TypeAttribute, "0.FDO/Record")
        record.set(DataAttribute, "self")
        record.addAttribute(nameAttr.pid, 42)
        adapter.add(record as unknown as CompleteFDORecord)
        const problems = await validator.validate(record)
        expect(codes(problems)).toContain("missing-profile")
        expect(codes(problems)).toContain("invalid-type")
    })

    it("warns about profiles that do not conform to ProfileDef", async () => {
        const { validator, adapter } = validatorWith([nameAttr])
        adapter.add(plainRecord("p/plainProfile", "0.FDO/Profile"))
        const record = targetRecord("t/plain-profile", "p/plainProfile")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([
            {
                severity: "warning",
                code: "unknown-profile",
                attribute: ProfileAttribute.pid,
                message:
                    "profile p/plainProfile does not conform to the 0.FDO/ProfileDef profile in the resolved validation graph",
            },
        ])
    })

    it("warns about profiles that are missing from a custom resolver graph", async () => {
        const graph = new PublishedFDOGraph()
        const record = targetRecord("t/ghost", "p/ghost")
        graph.addRecord(record)
        const validator = new DefaultValidator(new StubGraphResolver(graph))
        expect(await validator.validate(record)).toEqual([
            {
                severity: "warning",
                code: "unknown-profile",
                attribute: ProfileAttribute.pid,
                message:
                    "profile p/ghost is not part of the resolved validation graph",
            },
        ])
    })

    it("warns about attributes that have no definition record", async () => {
        const { validator, adapter } = validatorWith()
        adapter.add(plainRecord("test/plain", "0.FDO/Profile"))
        const record = targetRecord("t/plain-attr")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute("test/plain", "x")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([
            {
                severity: "warning",
                code: "unknown-attribute",
                attribute: "test/plain",
                message:
                    "attribute test/plain has no definition in the resolved validation graph",
            },
        ])
    })

    it("warns about attributes missing from a custom resolver graph", async () => {
        const graph = new PublishedFDOGraph()
        const record = targetRecord("t/extra-missing")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(extraAttr, "x")
        for (const def of ALL_ATTRIBUTE_DEFS) {
            if (def.pid === extraAttr.pid) continue
            graph.addRecord(converter.attributeToRecord(def))
        }
        graph.addRecord(converter.profileToRecord(profile))
        graph.addRecord(record)
        const validator = new DefaultValidator(new StubGraphResolver(graph))
        const problems = await validator.validate(record)
        expect(codes(problems)).toContain("unknown-attribute")
        expect(problems).toEqual([
            {
                severity: "warning",
                code: "unknown-attribute",
                attribute: extraAttr.pid,
                message: `attribute ${extraAttr.pid} has no definition in the resolved validation graph`,
            },
        ])
    })

    it("validates attributes that no profile declares", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/extra-valid")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(extraAttr, "x")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("reports missing required attributes", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/missing")
        record.set(tagsAttr, "x")
        adapter.add(record)
        expect(
            (await validator.validate(record)).filter(
                (p) => p.code === "missing-required-attribute",
            ),
        ).toEqual([
            {
                severity: "error",
                code: "missing-required-attribute",
                attribute: nameAttr.pid,
                message: `name (${nameAttr.pid}): required attribute is missing`,
            },
            {
                severity: "error",
                code: "missing-required-attribute",
                attribute: teamAttr.pid,
                message: `team (${teamAttr.pid}): required attribute is missing`,
            },
        ])
    })

    it("validates a record against every declared profile", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            profile,
            strictProfile,
            scopedProfile,
            profileA,
            profileB,
        ])
        const record = targetRecord("t/scoped", [
            profile.pid,
            scopedProfile.pid,
        ])
        record.set(nameAttr, "alice")
        adapter.add(record)
        expect(
            (await validator.validate(record))
                .filter((p) => p.code === "missing-required-attribute")
                .map((p) => p.attribute),
        ).toEqual(["test/team", "test/team"])
    })

    it("flags attributes not declared by the profile when denyAdditionalAttributes is set", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/strict", strictProfile.pid)
        record.set(nameAttr, "alice")
        record.set(extraAttr, "x")
        adapter.add(record)
        expect(
            (await validator.validate(record)).filter(
                (p) => p.code === "unexpected-attribute",
            ),
        ).toEqual([
            {
                severity: "error",
                code: "unexpected-attribute",
                attribute: extraAttr.pid,
                message: `attribute ${extraAttr.pid} is not allowed by profile ${strictProfile.pid} because denyAdditionalAttributes is set`,
            },
        ])
    })

    it("implicitly allows the root attributes for strict profiles", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/root", strictProfile.pid)
        record.set(nameAttr, "alice")
        adapter.add(record)
        expect(codes(await validator.validate(record))).not.toContain(
            "unexpected-attribute",
        )
    })

    it("does not flag extra attributes when the profile allows them", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/loose")
        record.set(nameAttr, "alice")
        record.set(extraAttr, "x")
        adapter.add(record)
        expect(codes(await validator.validate(record))).not.toContain(
            "unexpected-attribute",
        )
    })

    it("reports too many values for a single-value attribute", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/too-many")
        record.set(nameAttr, "alice")
        record.set("test/age", [30, 31])
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-cardinality",
        )
    })

    it("reports an empty required multi-value attribute", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/empty")
        record.set(nameAttr, "alice")
        record.set(teamAttr, [])
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-cardinality",
        )
    })

    it("reports wrong primitive types", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/types")
        record.set(nameAttr, "alice")
        record.addAttribute(ageAttr.pid, 1.5)
        record.addAttribute(scoreAttr.pid, "high")
        record.addAttribute(activeAttr.pid, "yes")
        record.addAttribute(tagsAttr.pid, 7)
        adapter.add(record)
        const typeProblems = (await validator.validate(record)).filter(
            (p) => p.code === "invalid-type",
        )
        expect(typeProblems.map((p) => p.attribute)).toEqual(
            expect.arrayContaining([
                "test/age",
                "test/score",
                "test/active",
                "test/tags",
            ]),
        )
    })

    it("enforces whitelist constraints", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/whitelist")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(nicknameAttr.pid, "carol")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "whitelist-violation",
        )
    })

    it("rejects non-primitive values on syntax attributes", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/object")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(rawAttr.pid, { bad: 1 })
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-type",
        )
    })

    it("reports non-numeric interval values as type errors", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/interval-string")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(rangeAttr.pid, "high")
        adapter.add(record)
        const problems = await validator.validate(record)
        expect(codes(problems)).toContain("invalid-type")
        expect(codes(problems)).not.toContain("numeric-interval-violation")
    })

    it("enforces a single-string whitelist", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/single-whitelist")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(selfAttr.pid, "other")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "whitelist-violation",
        )
        expect((await validator.validate(record)).length).toBe(1)
    })

    it("enforces blacklist constraints", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/blacklist")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(secretAttr, "forbidden")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "blacklist-violation",
        )
    })

    it("enforces regex constraints", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/regex")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(codeAttr, "abc")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "regex-violation",
        )
    })

    it("accepts values at inclusive interval boundaries", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/inclusive")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(shortAttr, "a")
        record.set(rangeAttr, 15)
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("enforces the numeric interval floor", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/floor")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(shortAttr, "toolong")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "numeric-interval-violation",
        )
    })

    it("does not apply numeric intervals to non-string values", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/interval-number")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(shortAttr.pid, 5)
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-type",
        )
        expect(codes(await validator.validate(record))).not.toContain(
            "numeric-interval-violation",
        )
    })

    it("enforces exclusive interval boundaries", async () => {
        const { validator, adapter } = validatorWith()
        const bottom = targetRecord("t/exclusive-bottom")
        bottom.set(nameAttr, "alice")
        bottom.set(teamAttr, ["a"])
        bottom.set(rangeAttr, 10)
        adapter.add(bottom)
        expect(codes(await validator.validate(bottom))).toContain(
            "numeric-interval-violation",
        )
        const top = targetRecord("t/exclusive-top")
        top.set(nameAttr, "alice")
        top.set(teamAttr, ["a"])
        top.set(rangeAttr, 20)
        adapter.add(top)
        expect(codes(await validator.validate(top))).toContain(
            "numeric-interval-violation",
        )
    })

    it("enforces allowedProfiles on profile references", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/profile-ref")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(relatedAttr, "profile/c")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "profile-ref-violation",
        )
    })

    it("enforces a single-string allowedProfiles", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/single-ref")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(singleRefAttr.pid, "profile/b")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "profile-ref-violation",
        )
    })

    it("rejects non-string profile reference values", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/free-ref")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(freeRefAttr.pid, 42)
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-type",
        )
    })

    it("enforces allowedAttributes on attrRefs", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/attr-ref")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(sourceAttr.pid, "test/name")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "attr-ref-violation",
        )
    })

    it("errors when an attrRef points to an attribute not on the record", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/attr-ref-absent")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(targetAttr.pid, "test/absent")
        adapter.add(record)
        const warning = (await validator.validate(record)).find(
            (p) => p.code === "attr-ref-violation" && p.severity === "error",
        )
        expect(warning).toBeDefined()
        expect(warning).toMatchObject({
            attribute: "test/target",
            severity: "error",
        })
    })

    it("accepts attrRefs to attributes present on the record", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/attr-ref-ok")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(targetAttr, "test/target")
        record.set(sourceAttr, "test/target")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("rejects non-string attrRef values", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/attr-ref-type")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(targetAttr.pid, 42)
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-type",
        )
    })

    it("requires combination values to be records", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-string")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboAttr.pid, "not-a-record")
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-type",
        )
        const arrayRecord = targetRecord("t/combo-array")
        arrayRecord.set(nameAttr, "alice")
        arrayRecord.set(teamAttr, ["a"])
        arrayRecord.set(comboAttr.pid, ["x"])
        adapter.add(arrayRecord)
        expect(codes(await validator.validate(arrayRecord))).toContain(
            "invalid-type",
        )
    })

    it("rejects over-length arrays in combination members", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-over")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboAttr.pid, { inner: ["x", "y"] })
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-cardinality",
        )
    })

    it("rejects combinations missing required members", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-empty-object")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboAttr.pid, {})
        adapter.add(record)
        const problems = await validator.validate(record)
        expect(codes(problems)).toContain("invalid-cardinality")
        expect(problems.some((p) => p.attribute === "c/inner")).toBe(true)
    })

    it("matches combination members by pid or name", async () => {
        const { validator, adapter } = validatorWith()
        const byPid = targetRecord("t/combo-by-pid")
        byPid.set(nameAttr, "alice")
        byPid.set(teamAttr, ["a"])
        byPid.addAttribute(comboAttr.pid, { "c/inner": "x" })
        adapter.add(byPid)
        expect(await validator.validate(byPid)).toEqual([])
        const byName = targetRecord("t/combo-by-name")
        byName.set(nameAttr, "alice")
        byName.set(teamAttr, ["a"])
        byName.addAttribute(comboAttr.pid, { inner: "x" })
        adapter.add(byName)
        expect(await validator.validate(byName)).toEqual([])
    })

    it("validates multi-value combination members", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-multi")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(nestedTeamComboAttr.pid, { team: ["a", "b"] })
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("rejects empty arrays for required multi-value combination members", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-empty-array")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(nestedTeamComboAttr.pid, { team: [] })
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-cardinality",
        )
    })

    it("rejects combination values with unknown keys", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-bogus")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboAttr.pid, { inner: "x", bogus: 1 })
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "combination-violation",
        )
    })

    it("validates combination member values", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-member-type")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboAttr.pid, { inner: 42 })
        adapter.add(record)
        const problems = await validator.validate(record)
        expect(
            problems.some(
                (p) => p.attribute === "c/inner" && p.code === "invalid-type",
            ),
        ).toBe(true)
    })

    it("accepts combinations without declared members", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/combo-free")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboEmptyAttr.pid, { anything: 1 })
        record.addAttribute(comboEmptyArrayAttr.pid, { anything: 1 })
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("rejects union values that match no member", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/union-no-match")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(unionAttr.pid, 42)
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "union-violation",
        )
    })

    it("accepts union values that match any member", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/union-match")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(unionAttr.pid, true)
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("accepts unions without declared members", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/union-free")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(unionEmptyAttr.pid, 123)
        record.addAttribute(unionEmptyArrayAttr.pid, 123)
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("accepts string values for vocabulary attributes", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/vocab-ok")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(vocabAttr, "term")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("requires vocabulary values to be strings", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/vocab-type")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(vocabAttr.pid, 3)
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-type",
        )
    })

    it("accepts string values for base attributes", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/base-ok")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(baseAttr, "note")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("requires base attribute values to be strings", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/base-type")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(baseAttr.pid, 42)
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-type",
        )
    })

    it("throws when validating a record without a PID", async () => {
        const { validator } = validatorWith()
        await expect(
            validator.validate(new DefaultFDORecord()),
        ).rejects.toThrow(/without a PID/)
    })

    it("throws when the record cannot be resolved", async () => {
        const adapter = new InMemoryAdapter()
        const validator = new DefaultValidator(adapter)
        const record = targetRecord("t/loner")
        await expect(validator.validate(record)).rejects.toThrow(
            /could not be resolved/,
        )
    })

    it("throws when a declared profile cannot be resolved", async () => {
        const { validator, adapter } = validatorWith([nameAttr], [])
        const record = targetRecord("t/ghost-profile", "profile/ghost")
        adapter.add(record)
        await expect(validator.validate(record)).rejects.toThrow(
            /Unable to handle profile with PID profile\/ghost/,
        )
    })

    it("throws when a present attribute cannot be resolved", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/ghost-attr")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute("t/definitely-missing", "x")
        adapter.add(record)
        await expect(validator.validate(record)).rejects.toThrow(
            /Unable to handle attribute with PID t\/definitely-missing/,
        )
    })

    it("throws when an attribute-referenced record cannot be resolved", async () => {
        const { validator, adapter } = validatorWith()
        adapter.records.delete(targetAttr.pid)
        const record = targetRecord("t/ghost-referenced")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(sourceAttr, "test/target")
        adapter.add(record)
        await expect(validator.validate(record)).rejects.toThrow(
            /Unable to handle record with PID test\/target/,
        )
    })

    it("uses a custom ValidationGraphResolver when passed", async () => {
        const graph = new PublishedFDOGraph()
        const record = targetRecord("t/custom")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        for (const def of ALL_ATTRIBUTE_DEFS) {
            graph.addRecord(converter.attributeToRecord(def))
        }
        graph.addRecord(converter.profileToRecord(profile))
        graph.addRecord(record)
        const validator = new DefaultValidator(new StubGraphResolver(graph))
        expect(await validator.validate(record)).toEqual([])
    })

    it("defaults to the handle.net resolver in the constructor", async () => {
        const validator = new DefaultValidator()
        await expect(
            validator.validate(new DefaultFDORecord()),
        ).rejects.toThrow(/without a PID/)
    })

    it("wraps a resolver adapter in a fresh graph resolver per validation", async () => {
        const { validator, adapter } = validatorWith()
        const first = targetRecord("t/first")
        first.set(nameAttr, "alice")
        first.set(teamAttr, ["a"])
        adapter.add(first)
        const second = targetRecord("t/second")
        second.set(nameAttr, "bob")
        second.set(teamAttr, ["b"])
        adapter.add(second)
        expect(await validator.validate(first)).toEqual([])
        expect(await validator.validate(second)).toEqual([])
    })
})

describe("DefaultValidationGraphResolver", () => {
    it("rejects a second resolution with the same resolver instance", async () => {
        const { adapter } = validatorWith()
        const record = targetRecord("t/twice")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        adapter.add(record)
        const resolver = new DefaultValidationGraphResolver(adapter)
        await resolver.resolveValidationGraph(record.PID)
        await expect(
            resolver.resolveValidationGraph(record.PID),
        ).rejects.toThrow(/has been used before/)
    })

    it("detects attributes referenced by profile requires and handles them once", async () => {
        const { validator, adapter } = validatorWith()
        const record = targetRecord("t/dedup")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.set(relatedAttr, "profile/a")
        record.set(singleRefAttr, "profile/a")
        record.set(targetAttr, "test/target")
        record.set(sourceAttr, "test/target")
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("resolves parent profiles of declared profiles", async () => {
        const parentProfile = Profile.make({
            pid: "profile/parent",
            name: "Parent Profile",
            attributes: [nameAttr],
        })
        const childA = Profile.make({
            pid: "profile/child-a",
            name: "Child A",
            attributes: [teamAttr],
            extends: parentProfile.pid,
        })
        const childB = Profile.make({
            pid: "profile/child-b",
            name: "Child B",
            attributes: [ageAttr],
            extends: "profile/parent",
        })
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            parentProfile,
            childA,
            childB,
        ])
        const record = targetRecord("t/children", [childA.pid, childB.pid])
        record.set(teamAttr, ["a"])
        record.set(ageAttr, 30)
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("collects refined profile attributes into the graph", async () => {
        const { adapter } = validatorWith()
        const refinedEntry = {
            FDO_basic_attribute: nameAttr.pid,
            FDO_cardinality: "0..*",
        }
        const refined = new DefaultFDORecord("p/refined")
        refined.set(TypeAttribute, "0.FDO/Profile")
        refined.set(DataAttribute, "self")
        refined.addProfile(ProfileDefProfile, {
            FDO_resource_name: "Refined",
            FDO_attribute: [refinedEntry, refinedEntry, nameAttr.pid],
        })
        assertIsComplete(refined)
        adapter.add(refined)
        const record = targetRecord("t/refined", "p/refined")
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        adapter.add(record)
        const resolver = new DefaultValidationGraphResolver(adapter)
        const graph = await resolver.resolveValidationGraph(record.PID)
        expect(graph.getRecord(nameAttr.pid)).toBeDefined()
        expect(graph.getRecord(teamAttr.pid)).toBeDefined()
    })

    it("collects refined combination members into the graph", async () => {
        const { adapter } = validatorWith()
        const refinedComboDef = Attribute.makeCombination({
            name: "refinedCombo",
            pid: "c/refinedCombo",
            cardinality: "0..1",
            allowedAttributesInCombination: [innerAttr],
        })
        const refinedCombo = converter.attributeToRecord(refinedComboDef)
        refinedCombo.set(AllowedAttributeInCombinationAttribute, {
            FDO_basic_attribute: innerAttr.pid,
            FDO_cardinality: "1..1",
        })
        adapter.add(refinedCombo)
        const record = targetRecord("t/refined-combo")
        record.addAttribute("c/refinedCombo", { inner: "x" })
        adapter.add(record)
        const resolver = new DefaultValidationGraphResolver(adapter)
        const graph = await resolver.resolveValidationGraph(record.PID)
        expect(graph.getRecord(innerAttr.pid)).toBeDefined()
    })

    it("fetches referenced records that are no definitions", async () => {
        const refToIncomplete = Attribute.makeProfileRef({
            name: "refIncomplete",
            pid: "test/refIncomplete",
            cardinality: "0..1",
            allowedProfiles: "t/incomplete-ref",
        })
        const smallProfile = Profile.make({
            pid: "p/small",
            name: "Small Profile",
            attributes: [refToIncomplete],
        })
        const { adapter } = validatorWith([refToIncomplete], [smallProfile])
        const incomplete = new DefaultFDORecord("t/incomplete-ref")
        incomplete.set(TypeAttribute, "0.FDO/Record")
        incomplete.set(DataAttribute, "self")
        adapter.add(incomplete as unknown as CompleteFDORecord)
        const record = targetRecord("t/ref-incomplete", smallProfile.pid)
        record.addAttribute(refToIncomplete.pid, "t/incomplete-ref")
        adapter.add(record)
        const resolver = new DefaultValidationGraphResolver(adapter)
        const graph = await resolver.resolveValidationGraph(record.PID)
        expect(graph.getRecord("t/incomplete-ref")).toBeDefined()
    })
})

describe("nested unions and combinations", () => {
    it("accepts a union whose members are unions and combinations", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const byCombination = targetRecord(
            "t/nested-combo",
            esotericProfile.pid,
        )
        byCombination.set(nameAttr, "alice")
        byCombination.set(teamAttr, ["a"])
        byCombination.addAttribute(nestedUnionAttr.pid, { inner: "x" })
        adapter.add(byCombination)
        expect(await validator.validate(byCombination)).toEqual([])
        const byString = targetRecord("t/nested-string", esotericProfile.pid)
        byString.set(nameAttr, "alice")
        byString.set(teamAttr, ["a"])
        byString.addAttribute(nestedUnionAttr.pid, "alice")
        adapter.add(byString)
        expect(await validator.validate(byString)).toEqual([])
        const byBool = targetRecord("t/nested-bool", esotericProfile.pid)
        byBool.set(nameAttr, "alice")
        byBool.set(teamAttr, ["a"])
        byBool.addAttribute(nestedUnionAttr.pid, true)
        adapter.add(byBool)
        expect(await validator.validate(byBool)).toEqual([])
    })

    it("rejects values matching no member of a nested union", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const record = targetRecord("t/nested-none", esotericProfile.pid)
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(nestedUnionAttr.pid, 42)
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "union-violation",
        )
    })

    it("accepts combinations whose members are combinations", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const record = targetRecord("t/combos", esotericProfile.pid)
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboOfCombosAttr.pid, {
            combo: { inner: "x" },
            comboWithTeam: { team: ["a", "b"] },
        })
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("validates values of nested combination members", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const record = targetRecord("t/combos-nested-type", esotericProfile.pid)
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboOfCombosAttr.pid, { combo: { inner: 42 } })
        adapter.add(record)
        const problems = await validator.validate(record)
        expect(
            problems.some(
                (p) => p.attribute === "c/inner" && p.code === "invalid-type",
            ),
        ).toBe(true)
    })

    it("rejects nested combinations missing required members", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const record = targetRecord("t/combos-missing", esotericProfile.pid)
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboOfCombosAttr.pid, { combo: {} })
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "invalid-cardinality",
        )
    })

    it("accepts combinations with a union member", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const record = targetRecord("t/combo-union-ok", esotericProfile.pid)
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboWithUnionAttr.pid, { kind: "alice" })
        adapter.add(record)
        expect(await validator.validate(record)).toEqual([])
    })

    it("rejects values no union member of a combination accepts", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const record = targetRecord("t/combo-union-bad", esotericProfile.pid)
        record.set(nameAttr, "alice")
        record.set(teamAttr, ["a"])
        record.addAttribute(comboWithUnionAttr.pid, { kind: 42 })
        adapter.add(record)
        expect(codes(await validator.validate(record))).toContain(
            "union-violation",
        )
    })

    it("validates attrRef members of combinations against the record", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const valid = targetRecord("t/combo-ref-ok", esotericProfile.pid)
        valid.set(nameAttr, "alice")
        valid.set(teamAttr, ["a"])
        valid.set(targetAttr, "test/target")
        valid.addAttribute(comboWithRefAttr.pid, { source: "test/target" })
        adapter.add(valid)
        expect(await validator.validate(valid)).toEqual([])
        const dangling = targetRecord("t/combo-ref-bad", esotericProfile.pid)
        dangling.set(nameAttr, "alice")
        dangling.set(teamAttr, ["a"])
        dangling.addAttribute(comboWithRefAttr.pid, { source: "test/target" })
        adapter.add(dangling)
        expect(codes(await validator.validate(dangling))).toContain(
            "attr-ref-violation",
        )
    })

    it("treats constrained union members as non-matches", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const whitelisted = targetRecord(
            "t/constrained-ok",
            esotericProfile.pid,
        )
        whitelisted.set(nameAttr, "alice")
        whitelisted.set(teamAttr, ["a"])
        whitelisted.addAttribute(constrainedUnionAttr.pid, "alice")
        adapter.add(whitelisted)
        expect(await validator.validate(whitelisted)).toEqual([])
        const offWhitelist = targetRecord(
            "t/constrained-bad",
            esotericProfile.pid,
        )
        offWhitelist.set(nameAttr, "alice")
        offWhitelist.set(teamAttr, ["a"])
        offWhitelist.addAttribute(constrainedUnionAttr.pid, "carol")
        adapter.add(offWhitelist)
        expect(codes(await validator.validate(offWhitelist))).toContain(
            "union-violation",
        )
        const otherMember = targetRecord(
            "t/constrained-bool",
            esotericProfile.pid,
        )
        otherMember.set(nameAttr, "alice")
        otherMember.set(teamAttr, ["a"])
        otherMember.addAttribute(constrainedUnionAttr.pid, true)
        adapter.add(otherMember)
        expect(await validator.validate(otherMember)).toEqual([])
    })

    it("matches interval-constrained union members", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const within = targetRecord("t/interval-in", esotericProfile.pid)
        within.set(nameAttr, "alice")
        within.set(teamAttr, ["a"])
        within.addAttribute(intervalUnionAttr.pid, 15)
        adapter.add(within)
        expect(await validator.validate(within)).toEqual([])
        const outside = targetRecord("t/interval-out", esotericProfile.pid)
        outside.set(nameAttr, "alice")
        outside.set(teamAttr, ["a"])
        outside.addAttribute(intervalUnionAttr.pid, 5)
        adapter.add(outside)
        expect(codes(await validator.validate(outside))).toContain(
            "union-violation",
        )
    })

    it("matches vocabulary union members", async () => {
        const { validator, adapter } = validatorWith(ALL_ATTRIBUTE_DEFS, [
            esotericProfile,
        ])
        const term = targetRecord("t/vocab-union", esotericProfile.pid)
        term.set(nameAttr, "alice")
        term.set(teamAttr, ["a"])
        term.addAttribute(vocabUnionAttr.pid, "term")
        adapter.add(term)
        expect(await validator.validate(term)).toEqual([])
        const nonString = targetRecord("t/vocab-union-bad", esotericProfile.pid)
        nonString.set(nameAttr, "alice")
        nonString.set(teamAttr, ["a"])
        nonString.addAttribute(vocabUnionAttr.pid, 5)
        adapter.add(nonString)
        expect(codes(await validator.validate(nonString))).toContain(
            "union-violation",
        )
    })
})

describe("attribute definition coverage", () => {
    it("covers every attribute definition type from the primitives package", () => {
        const defTypes = new Set([
            baseAttr.defType,
            nameAttr.defType,
            relatedAttr.defType,
            sourceAttr.defType,
            comboAttr.defType,
            unionAttr.defType,
            vocabAttr.defType,
        ])
        expect(defTypes).toEqual(
            new Set([
                "base",
                "syntax",
                "profileRef",
                "attrRef",
                "combination",
                "union",
                "vocabulary",
            ]),
        )
    })
})

describe("parseNumericInterval", () => {
    it("parses closed intervals", () => {
        expect(parseNumericInterval("[1, 3]")).toEqual({
            min: 1,
            max: 3,
            minInclusive: true,
            maxInclusive: true,
        })
    })

    it("parses open intervals", () => {
        expect(parseNumericInterval("(10,20)")).toEqual({
            min: 10,
            max: 20,
            minInclusive: false,
            maxInclusive: false,
        })
    })

    it("parses half-open intervals", () => {
        expect(parseNumericInterval("[1, 3)")).toEqual({
            min: 1,
            max: 3,
            minInclusive: true,
            maxInclusive: false,
        })
        expect(parseNumericInterval("(1, 3]")).toEqual({
            min: 1,
            max: 3,
            minInclusive: false,
            maxInclusive: true,
        })
    })

    it("returns undefined for malformed intervals", () => {
        expect(parseNumericInterval("1..3")).toBeUndefined()
    })
})
