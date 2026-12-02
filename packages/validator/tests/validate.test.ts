import { describe, expect, it } from "vitest"
import {
    Attribute,
    DefaultFDORecord,
    Profile,
    ProfileAttribute,
    reference,
} from "@fdo-sdk/primitives"
import type { ValidationDiagnostic } from "../src/index.js"
import { DefaultValidator, parseNumericInterval } from "../src/index.js"

function codes(problems: ValidationDiagnostic[]): string[] {
    return problems.map((problem) => problem.code)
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
})

const relatedAttr = Attribute.makeProfileRef({
    name: "related",
    pid: "test/related",
    cardinality: "0..*",
    allowedProfiles: ["profile/a", "profile/b"],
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

const validator = new DefaultValidator()
    .registerProfile(profile)
    .registerProfile(strictProfile)

function newRecord(
    profilePids: string | string[] = profile.pid,
): DefaultFDORecord {
    const record = new DefaultFDORecord()
    record.set(ProfileAttribute, profilePids)
    return record
}

describe("DefaultValidator", () => {
    describe("validateRecord", () => {
        it("returns no problems for a valid record", () => {
            const record = newRecord()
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
            record.set(rawAttr, 42)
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
            expect(validator.validateRecord(record)).toEqual([])
        })

        it("warns when the record declares no profile", () => {
            const record = new DefaultFDORecord()
            record.set(nameAttr, "alice")
            expect(validator.validateRecord(record)).toEqual([
                {
                    severity: "warning",
                    code: "missing-profile",
                    attribute: ProfileAttribute.pid,
                    message:
                        "record does not declare a profile PID (0.FDO/Profile); profile conformance cannot be validated",
                },
            ])
        })

        it("still validates attributes when no profile is declared", () => {
            const record = new DefaultFDORecord()
            record.addAttribute(nameAttr.pid, 42)
            const problems = validator.validateRecord(record)
            expect(codes(problems)).toContain("missing-profile")
            expect(codes(problems)).toContain("invalid-type")
        })

        it("warns about profiles that were not registered", () => {
            const record = newRecord("profile/unknown")
            expect(validator.validateRecord(record)).toEqual([
                {
                    severity: "warning",
                    code: "unknown-profile",
                    attribute: ProfileAttribute.pid,
                    message: "profile profile/unknown is not registered",
                },
            ])
        })

        it("warns about attributes that were not registered", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(extraAttr, "x")
            expect(validator.validateRecord(record)).toEqual([
                {
                    severity: "warning",
                    code: "unknown-attribute",
                    attribute: extraAttr.pid,
                    message: `attribute ${extraAttr.pid} is not registered`,
                },
            ])
        })

        it("reports missing required attributes", () => {
            const record = newRecord()
            record.set(tagsAttr, "x")
            expect(
                validator
                    .validateRecord(record)
                    .filter((p) => p.code === "missing-required-attribute"),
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

        it("validates a record against every declared profile", () => {
            const scoped = Profile.make({
                pid: "profile/scoped",
                name: "Scoped Profile",
                attributes: [nameAttr, teamAttr],
            })
            const scopedValidator = new DefaultValidator()
                .registerProfile(profile)
                .registerProfile(scoped)
            const record = newRecord([profile.pid, scoped.pid])
            record.set(nameAttr, "alice")
            expect(
                scopedValidator
                    .validateRecord(record)
                    .filter((p) => p.code === "missing-required-attribute")
                    .map((p) => p.attribute),
            ).toEqual(["test/team", "test/team"])
        })

        it("flags attributes not declared by the profile when denyAdditionalAttributes is set", () => {
            const record = newRecord(strictProfile.pid)
            record.set(nameAttr, "alice")
            record.set(extraAttr, "x")
            expect(
                validator
                    .validateRecord(record)
                    .filter((p) => p.code === "unexpected-attribute"),
            ).toEqual([
                {
                    severity: "error",
                    code: "unexpected-attribute",
                    attribute: extraAttr.pid,
                    message: `attribute ${extraAttr.pid} is not allowed by profile ${strictProfile.pid} because denyAdditionalAttributes is set`,
                },
            ])
        })

        it("implicitly allows the root attributes for strict profiles", () => {
            const record = new DefaultFDORecord()
            record.set(ProfileAttribute, strictProfile.pid)
            record.set(nameAttr, "alice")
            expect(codes(validator.validateRecord(record))).not.toContain(
                "unexpected-attribute",
            )
        })

        it("does not flag extra attributes when the profile allows them", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(extraAttr, "x")
            expect(codes(validator.validateRecord(record))).not.toContain(
                "unexpected-attribute",
            )
        })

        it("reports too many values for a single-value attribute", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set("test/age", [30, 31])
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-cardinality",
            )
        })

        it("reports an empty required multi-value attribute", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, [])
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-cardinality",
            )
        })

        it("reports wrong primitive types", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.addAttribute(ageAttr.pid, 1.5)
            record.addAttribute(scoreAttr.pid, "high")
            record.addAttribute(activeAttr.pid, "yes")
            record.addAttribute(tagsAttr.pid, 7)
            const typeProblems = validator
                .validateRecord(record)
                .filter((p) => p.code === "invalid-type")
            expect(typeProblems.map((p) => p.attribute)).toEqual(
                expect.arrayContaining([
                    "test/age",
                    "test/score",
                    "test/active",
                    "test/tags",
                ]),
            )
        })

        it("accepts reference markers where string values are expected", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(relatedAttr, reference("profile/b"))
            record.set(freeRefAttr, reference("LOCAL/whatever"))
            expect(validator.validateRecord(record)).toEqual([])
        })

        it("rejects a reference marker for a non-string attribute", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(activeAttr.pid, reference("LOCAL/x"))
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
        })

        it("enforces whitelist constraints", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(nicknameAttr, "carol")
            expect(codes(validator.validateRecord(record))).toContain(
                "whitelist-violation",
            )
        })

        it("accepts reference markers on string and untyped syntax attributes", () => {
            const record = newRecord()
            record.addAttribute(nameAttr.pid, reference("LOCAL/x"))
            record.set(teamAttr, ["a"])
            record.addAttribute(rawAttr.pid, reference("LOCAL/y"))
            expect(validator.validateRecord(record)).toEqual([])
        })

        it("rejects non-primitive values on untyped syntax attributes", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(rawAttr.pid, { bad: 1 })
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
        })

        it("reports non-numeric interval values as type errors", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(rangeAttr.pid, "high")
            const problems = validator.validateRecord(record)
            expect(codes(problems)).toContain("invalid-type")
            expect(codes(problems)).not.toContain("numeric-interval-violation")
        })

        it("enforces a single-string whitelist", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(selfAttr.pid, "other")
            expect(codes(validator.validateRecord(record))).toContain(
                "whitelist-violation",
            )
            expect(validator.validateRecord(record).length).toBe(1)
        })

        it("enforces blacklist constraints", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(secretAttr, "forbidden")
            expect(codes(validator.validateRecord(record))).toContain(
                "blacklist-violation",
            )
        })

        it("enforces regex constraints", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(codeAttr, "abc")
            expect(codes(validator.validateRecord(record))).toContain(
                "regex-violation",
            )
        })

        it("accepts values at inclusive interval boundaries", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(shortAttr, "a")
            record.set(rangeAttr, 15)
            expect(validator.validateRecord(record)).toEqual([])
        })

        it("enforces the numeric interval floor", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(shortAttr, "toolong")
            expect(codes(validator.validateRecord(record))).toContain(
                "numeric-interval-violation",
            )
        })

        it("does not apply numeric intervals to non-string values", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(shortAttr.pid, 5)
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
            expect(codes(validator.validateRecord(record))).not.toContain(
                "numeric-interval-violation",
            )
        })

        it("enforces exclusive interval boundaries", () => {
            const bottom = newRecord()
            bottom.set(nameAttr, "alice")
            bottom.set(teamAttr, ["a"])
            bottom.set(rangeAttr, 10)
            expect(codes(validator.validateRecord(bottom))).toContain(
                "numeric-interval-violation",
            )
            const top = newRecord()
            top.set(nameAttr, "alice")
            top.set(teamAttr, ["a"])
            top.set(rangeAttr, 20)
            expect(codes(validator.validateRecord(top))).toContain(
                "numeric-interval-violation",
            )
        })

        it("enforces allowedProfiles on profile references", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(relatedAttr, "profile/c")
            expect(codes(validator.validateRecord(record))).toContain(
                "profile-ref-violation",
            )
        })

        it("enforces a single-string allowedProfiles", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(singleRefAttr.pid, "profile/b")
            expect(codes(validator.validateRecord(record))).toContain(
                "profile-ref-violation",
            )
        })

        it("rejects non-string profile reference values", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(freeRefAttr.pid, 42)
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
        })

        it("enforces allowedAttributes on attrRefs", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(sourceAttr.pid, "test/name")
            expect(codes(validator.validateRecord(record))).toContain(
                "attr-ref-violation",
            )
        })

        it("warns when an attrRef points to an attribute not on the record", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(targetAttr.pid, "test/absent")
            const warning = validator
                .validateRecord(record)
                .find(
                    (p) =>
                        p.code === "attr-ref-violation" &&
                        p.severity === "warning",
                )
            expect(warning).toBeDefined()
            expect(warning).toMatchObject({
                attribute: "test/target",
                severity: "warning",
            })
        })

        it("rejects non-string attrRef values", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(targetAttr.pid, 42)
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
        })

        it("requires combination values to be records", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(comboAttr.pid, "not-a-record")
            const arrayRecord = newRecord()
            arrayRecord.set(nameAttr, "alice")
            arrayRecord.set(teamAttr, ["a"])
            arrayRecord.addAttribute(comboAttr.pid, ["x"])
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
            expect(codes(validator.validateRecord(arrayRecord))).toContain(
                "invalid-type",
            )
        })

        it("rejects array values in combination members", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(comboAttr.pid, { inner: ["x"] })
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
        })

        it("rejects combination values with unknown keys", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(comboAttr.pid, { inner: "x", bogus: 1 })
            expect(codes(validator.validateRecord(record))).toContain(
                "combination-violation",
            )
        })

        it("validates combination member values", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(comboAttr.pid, { inner: 42 })
            const problems = validator.validateRecord(record)
            expect(
                problems.some(
                    (p) =>
                        p.attribute === "c/inner" && p.code === "invalid-type",
                ),
            ).toBe(true)
        })

        it("accepts combinations without declared members", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(comboEmptyAttr.pid, { anything: 1 })
            record.addAttribute(comboEmptyArrayAttr.pid, { anything: 1 })
            expect(validator.validateRecord(record)).toEqual([])
        })

        it("rejects union values that match no member", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(unionAttr.pid, 42)
            expect(codes(validator.validateRecord(record))).toContain(
                "union-violation",
            )
        })

        it("accepts union values that match any member", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(unionAttr.pid, true)
            record.addAttribute(rawAttr.pid, true)
            expect(validator.validateRecord(record)).toEqual([])
        })

        it("accepts unions without declared members", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(unionEmptyAttr.pid, 123)
            record.addAttribute(unionEmptyArrayAttr.pid, 123)
            expect(validator.validateRecord(record)).toEqual([])
        })

        it("requires vocabulary values to be strings", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(vocabAttr.pid, 3)
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
        })

        it("requires base attribute values to be strings", () => {
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.addAttribute(baseAttr.pid, 42)
            expect(codes(validator.validateRecord(record))).toContain(
                "invalid-type",
            )
        })
    })

    describe("validateAttributes", () => {
        it("validates present attributes without checking profile requirements", () => {
            const record = new DefaultFDORecord()
            record.addAttribute(nameAttr.pid, 42)
            expect(validator.validateAttributes(record)).toEqual([
                {
                    severity: "error",
                    code: "invalid-type",
                    attribute: nameAttr.pid,
                    message: `name (${nameAttr.pid}): expected string, got number`,
                },
            ])
        })

        it("does not report missing required attributes", () => {
            const record = new DefaultFDORecord()
            record.set(nameAttr, "alice")
            expect(validator.validateAttributes(record)).toEqual([])
        })

        it("skips the profile attribute", () => {
            const record = new DefaultFDORecord()
            record.set(ProfileAttribute, profile.pid)
            expect(validator.validateAttributes(record)).toEqual([])
        })

        it("warns about attributes that were not registered", () => {
            const record = new DefaultFDORecord()
            record.set(extraAttr, "x")
            expect(validator.validateAttributes(record)).toEqual([
                {
                    severity: "warning",
                    code: "unknown-attribute",
                    attribute: extraAttr.pid,
                    message: `attribute ${extraAttr.pid} is not registered`,
                },
            ])
        })
    })

    describe("registration", () => {
        it("registerAttribute enables validation of attributes outside profiles", () => {
            const standalone = new DefaultValidator().registerAttribute(
                extraAttr,
            )
            const record = new DefaultFDORecord()
            record.set(extraAttr, "x")
            expect(standalone.validateAttributes(record)).toEqual([])
        })

        it("validates registered attributes that no profile declares", () => {
            const standalone = new DefaultValidator()
                .registerProfile(profile)
                .registerAttribute(extraAttr)
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            record.set(extraAttr, "x")
            expect(standalone.validateRecord(record)).toEqual([])
        })

        it("returns the validator to allow chaining", () => {
            const chained = new DefaultValidator()
            expect(chained.registerProfile(profile)).toBe(chained)
            expect(chained.registerAttribute(extraAttr)).toBe(chained)
        })
    })

    describe("addProfiles", () => {
        it("registers an array of profiles", () => {
            const helperValidator = new DefaultValidator().addProfiles([
                profile,
            ])
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            expect(helperValidator.validateRecord(record)).toEqual([])
        })

        it("registers profiles from a record", () => {
            const helperValidator = new DefaultValidator().addProfiles({
                test: profile,
            })
            const record = newRecord()
            record.set(nameAttr, "alice")
            record.set(teamAttr, ["a"])
            expect(helperValidator.validateRecord(record)).toEqual([])
        })

        it("returns the validator", () => {
            const chained = new DefaultValidator()
            expect(chained.addProfiles([profile])).toBe(chained)
        })
    })

    describe("addAttributes", () => {
        it("registers an array of attributes", () => {
            const helperValidator = new DefaultValidator().addAttributes([
                extraAttr,
            ])
            const record = new DefaultFDORecord()
            record.set(extraAttr, "x")
            expect(helperValidator.validateAttributes(record)).toEqual([])
        })

        it("registers attributes from a record", () => {
            const helperValidator = new DefaultValidator().addAttributes({
                extra: extraAttr,
            })
            const record = new DefaultFDORecord()
            record.set(extraAttr, "x")
            expect(helperValidator.validateAttributes(record)).toEqual([])
        })

        it("returns the validator", () => {
            const chained = new DefaultValidator()
            expect(chained.addAttributes([extraAttr])).toBe(chained)
        })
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
