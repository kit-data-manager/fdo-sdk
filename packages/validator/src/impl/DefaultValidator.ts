import type {
    AttributeDefAttrRef,
    AttributeDefCombination,
    AttributeDefProfileRef,
    AttributeDefSyntax,
    AttributeDefUnion,
    AttributeDefVocabularyRef,
    CardinalityType,
    CompleteFDORecord,
    DefaultAttributeDef,
    PID,
    ProfileDef,
    ReadOnlyFDOGraph,
    ReadOnlyFDORecord,
    ResolveAdapter,
} from "@fdo-sdk/primitives"
import {
    DataAttribute,
    ProfileAttribute,
    TypeAttribute,
} from "@fdo-sdk/primitives"
import {
    DefaultRecordConverter,
    type RecordConverter,
} from "@fdo-sdk/conversion"
import { HandleNetResolver } from "@fdo-sdk/handle.net"
import type { ValidationGraphResolver, Validator } from "../interfaces/index.js"
import type {
    NumericInterval,
    ValidationCode,
    ValidationDiagnostic,
    ValidationSeverity,
} from "../types.js"
import { parseNumericInterval } from "../utils.js"
import { DefaultValidationGraphResolver } from "./DefaultValidationGraphResolver.js"

type SyntaxDef = AttributeDefSyntax<
    string,
    CardinalityType,
    "string" | "number" | "integer" | "boolean",
    string | string[] | undefined
>
type ProfileRefDef = AttributeDefProfileRef<string, CardinalityType>
type AttrRefDef = AttributeDefAttrRef<string, CardinalityType>
type CombinationDef = AttributeDefCombination<
    string,
    CardinalityType,
    DefaultAttributeDef[]
>
type UnionDef = AttributeDefUnion<
    string,
    CardinalityType,
    DefaultAttributeDef[]
>
type VocabularyDef = AttributeDefVocabularyRef<string, CardinalityType>

/**
 * Attributes that the root profile requires on every FDO record. They are
 * implicitly allowed, so they never count as unexpected attributes, even for
 * profiles that set `denyAdditionalAttributes`.
 */
const ROOT_ATTRIBUTE_PIDS: ReadonlySet<PID> = new Set([
    TypeAttribute.pid,
    ProfileAttribute.pid,
    DataAttribute.pid,
])

/**
 * {@link Validator} implementation that resolves all profiles and attribute
 * definitions through a validation graph instead of using registries.
 *
 * The default uses the handle.net resolver as its {@link ResolveAdapter};
 * pass a different adapter or a custom {@link ValidationGraphResolver} to
 * validate against another backend. Adapters are wrapped in a fresh
 * {@link DefaultValidationGraphResolver} for every validation; a custom graph
 * resolver is used as given and manages its own lifecycle.
 */
export class DefaultValidator implements Validator {
    readonly #adapter: ResolveAdapter | null
    readonly #graphResolver: ValidationGraphResolver | null
    readonly #converter: RecordConverter

    constructor(
        resolverOrGraphResolver?: ResolveAdapter | ValidationGraphResolver,
        converter: RecordConverter = new DefaultRecordConverter(),
    ) {
        if (resolverOrGraphResolver === undefined) {
            this.#adapter = new HandleNetResolver()
            this.#graphResolver = null
        } else if (isValidationGraphResolver(resolverOrGraphResolver)) {
            this.#graphResolver = resolverOrGraphResolver
            this.#adapter = null
        } else {
            this.#adapter = resolverOrGraphResolver
            this.#graphResolver = null
        }
        this.#converter = converter
    }

    async validate(record: ReadOnlyFDORecord): Promise<ValidationDiagnostic[]> {
        if (record.PID === undefined) {
            throw new Error(
                "Cannot validate a record without a PID: the validation graph is resolved through the record PID",
            )
        }

        const graph = await this.#resolveGraph(record.PID)

        const problems: ValidationDiagnostic[] = []
        const declaredProfiles = declaredProfilePids(record.getProfile())
        const attributes = record.getAll()

        if (declaredProfiles.length === 0) {
            problems.push({
                severity: "error",
                code: "missing-profile",
                attribute: ProfileAttribute.pid,
                message:
                    "record does not declare a profile PID (0.FDO/Profile); profile conformance is mandatory",
            })
        }

        const definitions = new Map<PID, DefaultAttributeDef>()
        for (const profilePid of declaredProfiles) {
            const profileRecord = graph.getRecord(profilePid)
            if (profileRecord === undefined) {
                problems.push({
                    severity: "warning",
                    code: "unknown-profile",
                    attribute: ProfileAttribute.pid,
                    message: `profile ${profilePid} is not part of the resolved validation graph`,
                })
                continue
            }
            if (!this.#converter.isProfileDefRecord(profileRecord)) {
                problems.push({
                    severity: "warning",
                    code: "unknown-profile",
                    attribute: ProfileAttribute.pid,
                    message: `profile ${profilePid} does not conform to the 0.FDO/ProfileDef profile in the resolved validation graph`,
                })
                continue
            }
            const profile = this.#converter.recordToProfile(
                profileRecord,
                graph,
            )
            validateProfile(attributes, profile, problems)
            for (const def of profile.attributes) {
                definitions.set(def.pid, def)
            }
        }

        for (const [pid, value] of attributes) {
            if (ROOT_ATTRIBUTE_PIDS.has(pid)) continue
            const definition =
                definitions.get(pid) ?? this.#attributeDefinition(pid, graph)
            if (definition === undefined) {
                problems.push({
                    severity: "warning",
                    code: "unknown-attribute",
                    attribute: pid,
                    message: `attribute ${pid} has no definition in the resolved validation graph`,
                })
                continue
            }
            validateValue(record, definition, value, problems)
        }

        return problems
    }

    #attributeDefinition(
        pid: PID,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
    ): DefaultAttributeDef | undefined {
        const record = graph.getRecord(pid)
        if (record === undefined) return undefined
        if (!this.#converter.isAttributeDefRecord(record)) return undefined
        return this.#converter.recordToAttribute(record, graph)
    }

    async #resolveGraph(
        pid: PID,
    ): Promise<ReadOnlyFDOGraph<CompleteFDORecord>> {
        if (this.#graphResolver !== null) {
            return this.#graphResolver.resolveValidationGraph(pid)
        }
        return new DefaultValidationGraphResolver(
            this.#adapter!,
        ).resolveValidationGraph(pid)
    }
}

function validateProfile(
    attributes: ReadonlyMap<PID, unknown>,
    profile: ProfileDef<readonly DefaultAttributeDef[]>,
    problems: ValidationDiagnostic[],
): void {
    const declaredPids = new Set(
        profile.attributes.map((attribute) => attribute.pid),
    )
    for (const def of profile.attributes) {
        if (
            attributes.get(def.pid) === undefined &&
            cardinalityBound(def.cardinality).min >= 1
        ) {
            problems.push(
                attributeProblem(
                    def,
                    "missing-required-attribute",
                    "error",
                    "required attribute is missing",
                ),
            )
        }
    }
    if (profile.denyAdditionalAttributes) {
        for (const pid of attributes.keys()) {
            if (!declaredPids.has(pid) && !ROOT_ATTRIBUTE_PIDS.has(pid)) {
                problems.push({
                    severity: "error",
                    code: "unexpected-attribute",
                    attribute: pid,
                    message: `attribute ${pid} is not allowed by profile ${profile.pid} because denyAdditionalAttributes is set`,
                })
            }
        }
    }
}

function validateValue(
    record: ReadOnlyFDORecord,
    def: DefaultAttributeDef,
    value: unknown,
    problems: ValidationDiagnostic[],
): void {
    const { min, max } = cardinalityBound(def.cardinality)
    if (Array.isArray(value)) {
        if (max !== Infinity && value.length > max) {
            problems.push(
                attributeProblem(
                    def,
                    "invalid-cardinality",
                    "error",
                    `single-value attribute must not have more than one value (got ${value.length})`,
                ),
            )
        }
        if (value.length < min) {
            problems.push(
                attributeProblem(
                    def,
                    "invalid-cardinality",
                    "error",
                    `attribute requires at least ${min} value(s) (got ${value.length})`,
                ),
            )
        }
    }
    const entries = Array.isArray(value) ? value : [value]
    for (const entry of entries) {
        problems.push(...entryProblems(record, def, entry))
    }
}

function entryProblems(
    record: ReadOnlyFDORecord,
    def: DefaultAttributeDef,
    value: unknown,
): ValidationDiagnostic[] {
    if (isSyntaxDef(def)) return syntaxProblems(def, value)
    if (isProfileRefDef(def)) return profileRefProblems(def, value)
    if (isAttrRefDef(def)) return attrRefProblems(record, def, value)
    if (isCombinationDef(def)) return combinationProblems(record, def, value)
    if (isUnionDef(def)) return unionProblems(record, def, value)
    if (isVocabularyDef(def)) {
        if (typeof value !== "string") {
            return [expectedType(def, "vocabulary term (string)", value)]
        }
        return []
    }
    // base attributes
    if (typeof value !== "string") {
        return [expectedType(def, "string", value)]
    }
    return []
}

function syntaxProblems(
    def: SyntaxDef,
    value: unknown,
): ValidationDiagnostic[] {
    const problems: ValidationDiagnostic[] = []
    const primitive = def.primitiveDataType
    const validType =
        primitive === "string"
            ? typeof value === "string"
            : primitive === "number"
              ? typeof value === "number"
              : primitive === "integer"
                ? typeof value === "number" && Number.isInteger(value)
                : typeof value === "boolean"
    if (!validType) {
        problems.push(expectedType(def, primitive, value))
    }

    if (typeof value === "string") {
        if (
            def.whitelist !== undefined &&
            !normalizeList(def.whitelist).has(value)
        ) {
            problems.push(
                attributeProblem(
                    def,
                    "whitelist-violation",
                    "error",
                    `value "${value}" is not in the whitelist`,
                ),
            )
        }
        if (
            def.blacklist !== undefined &&
            normalizeList(def.blacklist).has(value)
        ) {
            problems.push(
                attributeProblem(
                    def,
                    "blacklist-violation",
                    "error",
                    `value "${value}" is on the blacklist`,
                ),
            )
        }
        if (def.regex !== undefined && !new RegExp(def.regex).test(value)) {
            problems.push(
                attributeProblem(
                    def,
                    "regex-violation",
                    "error",
                    `value "${value}" does not match /${def.regex}/`,
                ),
            )
        }
    }

    if (def.numericInterval !== undefined) {
        const interval = parseNumericInterval(def.numericInterval)
        const subject =
            primitive === "string"
                ? typeof value === "string"
                    ? value.length
                    : undefined
                : typeof value === "number"
                  ? value
                  : undefined
        if (
            interval !== undefined &&
            subject !== undefined &&
            intervalViolated(subject, interval)
        ) {
            problems.push(
                attributeProblem(
                    def,
                    "numeric-interval-violation",
                    "error",
                    `value is outside the allowed interval ${def.numericInterval}`,
                ),
            )
        }
    }
    return problems
}

function profileRefProblems(
    def: ProfileRefDef,
    value: unknown,
): ValidationDiagnostic[] {
    if (typeof value !== "string") {
        return [expectedType(def, "profile PID or reference", value)]
    }
    if (
        def.allowedProfiles !== undefined &&
        !normalizeList(def.allowedProfiles).has(value)
    ) {
        return [
            attributeProblem(
                def,
                "profile-ref-violation",
                "error",
                `profile "${value}" is not in the allowed profiles`,
            ),
        ]
    }
    return []
}

function attrRefProblems(
    record: ReadOnlyFDORecord,
    def: AttrRefDef,
    value: unknown,
): ValidationDiagnostic[] {
    if (typeof value !== "string") {
        return [expectedType(def, "attribute PID", value)]
    }
    if (
        def.allowedAttributes !== undefined &&
        !normalizeList(def.allowedAttributes).has(value)
    ) {
        return [
            attributeProblem(
                def,
                "attr-ref-violation",
                "error",
                `attribute "${value}" is not in the allowed attributes`,
            ),
        ]
    }
    if (!record.has(value)) {
        return [
            attributeProblem(
                def,
                "attr-ref-violation",
                "error",
                `referenced attribute "${value}" is not present on this record`,
            ),
        ]
    }
    return []
}

function combinationProblems(
    record: ReadOnlyFDORecord,
    def: CombinationDef,
    value: unknown,
): ValidationDiagnostic[] {
    if (!isRecord(value)) {
        return [expectedType(def, "JSON object of member attributes", value)]
    }
    const members = def.allowedAttributesInCombination
    if (members === undefined || members.length === 0) return []
    const problems: ValidationDiagnostic[] = []
    for (const [key, memberValue] of Object.entries(value)) {
        const member = members.find(
            (candidate) => candidate.pid === key || candidate.name === key,
        )
        if (member === undefined) {
            problems.push(
                attributeProblem(
                    def,
                    "combination-violation",
                    "error",
                    `combination key "${key}" is not a member of this combination`,
                ),
            )
        } else {
            validateValue(record, member, memberValue, problems)
        }
    }
    for (const member of members) {
        if (
            cardinalityBound(member.cardinality).min >= 1 &&
            !(member.pid in value) &&
            !(member.name in value)
        ) {
            problems.push(
                attributeProblem(
                    member,
                    "invalid-cardinality",
                    "error",
                    "required combination member is missing",
                ),
            )
        }
    }
    return problems
}

function unionProblems(
    record: ReadOnlyFDORecord,
    def: UnionDef,
    value: unknown,
): ValidationDiagnostic[] {
    const members = def.allowedAttributesInUnion
    if (members === undefined || members.length === 0) return []
    const matches = members.some(
        (member) => entryProblems(record, member, value).length === 0,
    )
    if (matches) return []
    return [
        attributeProblem(
            def,
            "union-violation",
            "error",
            "value does not match any member of the union",
        ),
    ]
}

function declaredProfilePids(value: string | string[] | undefined): PID[] {
    if (value === undefined) return []
    const entries = Array.isArray(value) ? value : [value]
    return entries.filter((entry): entry is PID => typeof entry === "string")
}

function isValidationGraphResolver(
    value: ResolveAdapter | ValidationGraphResolver,
): value is ValidationGraphResolver {
    return "resolveValidationGraph" in value
}

function isSyntaxDef(def: DefaultAttributeDef): def is SyntaxDef {
    return def.defType === "syntax"
}

function isProfileRefDef(def: DefaultAttributeDef): def is ProfileRefDef {
    return def.defType === "profileRef"
}

function isAttrRefDef(def: DefaultAttributeDef): def is AttrRefDef {
    return def.defType === "attrRef"
}

function isCombinationDef(def: DefaultAttributeDef): def is CombinationDef {
    return def.defType === "combination"
}

function isUnionDef(def: DefaultAttributeDef): def is UnionDef {
    return def.defType === "union"
}

function isVocabularyDef(def: DefaultAttributeDef): def is VocabularyDef {
    return def.defType === "vocabulary"
}

function intervalViolated(subject: number, interval: NumericInterval): boolean {
    return (
        subject < interval.min ||
        (subject === interval.min && !interval.minInclusive) ||
        subject > interval.max ||
        (subject === interval.max && !interval.maxInclusive)
    )
}

function cardinalityBound(cardinality: string): { min: number; max: number } {
    const separator = cardinality.indexOf("..")
    const minRaw = cardinality.slice(0, separator)
    const maxRaw = cardinality.slice(separator + 2)
    return {
        min: Number(minRaw),
        max: maxRaw === "*" ? Infinity : Number(maxRaw),
    }
}

function normalizeList(values: string | string[]): Set<string> {
    return new Set(typeof values === "string" ? [values] : values)
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}

function expectedType(
    def: DefaultAttributeDef,
    expected: string,
    value: unknown,
): ValidationDiagnostic {
    return attributeProblem(
        def,
        "invalid-type",
        "error",
        `expected ${expected}, got ${describe(value)}`,
    )
}

function describe(value: unknown): string {
    return typeof value
}

function attributeProblem(
    def: DefaultAttributeDef,
    code: ValidationCode,
    severity: ValidationSeverity,
    detail: string,
): ValidationDiagnostic {
    return {
        severity,
        code,
        attribute: def.pid,
        message: `${def.name} (${def.pid}): ${detail}`,
    }
}
