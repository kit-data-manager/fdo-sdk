import * as ts from "typescript"
import type {
    AnyAttributeDef,
    AttributeDefAttrRef,
    AttributeDefCombination,
    AttributeDefProfileRef,
    AttributeDefSyntax,
    AttributeDefUnion,
    AttributeDefVocabularyRef,
    CardinalityType,
    CompleteFDORecord,
    DefaultAttributeDef,
    DefaultProfileDef,
    PrimitiveTypes,
    ReadOnlyFDOGraph,
} from "@fdo-sdk/primitives"
import { isComplete, PublishedFDOGraph } from "@fdo-sdk/primitives"
import {
    DefaultRecordConverter,
    type RecordConverter,
} from "@fdo-sdk/conversion"
import type { FDO_SDK_CodeGenerator } from "../interfaces/index.js"

const PRINTER = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed })
const SOURCE_FILE = ts.createSourceFile(
    "generated.ts",
    "",
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TS,
)

export class DefaultCodeGenerator implements FDO_SDK_CodeGenerator {
    readonly #converter: RecordConverter

    constructor(converter: RecordConverter = new DefaultRecordConverter()) {
        this.#converter = converter
    }

    graphToCode(graph: ReadOnlyFDOGraph): string {
        const convertedGraph = toCompleteGraph(graph)

        const attributes = new Map<string, AnyAttributeDef>()
        const profiles = new Map<string, DefaultProfileDef>()

        for (const record of convertedGraph.asArray()) {
            if (this.#converter.isAttributeDefRecord(record)) {
                const attribute = this.#converter.recordToAttribute(
                    record,
                    convertedGraph,
                )
                attributes.set(attribute.pid, attribute)
            } else if (this.#converter.isProfileDefRecord(record)) {
                const profile = this.#converter.recordToProfile(
                    record,
                    convertedGraph,
                )
                profiles.set(profile.pid, profile)
            }
        }

        const sortedAttributes = [...attributes.values()].sort((a, b) =>
            a.pid.localeCompare(b.pid),
        )
        const orderedAttributes = topologicalOrder(sortedAttributes, attributes)
        const attributeNames = new Map<string, string>()
        orderedAttributes.forEach((attribute, index) => {
            attributeNames.set(attribute.pid, `attribute_${index}`)
        })

        const sortedProfiles = [...profiles.values()].sort((a, b) =>
            a.pid.localeCompare(b.pid),
        )

        const statements: ts.Statement[] = []

        const importedNames: string[] = []
        if (attributes.size > 0) importedNames.push("Attribute")
        if (profiles.size > 0) importedNames.push("Profile")
        if (importedNames.length > 0) {
            statements.push(createImportDeclaration(importedNames))
        }

        for (const attribute of orderedAttributes) {
            const name = attributeNames.get(attribute.pid)!
            statements.push(
                createConstDeclaration(
                    name,
                    renderAttribute(attribute, attributeNames, attributes),
                ),
            )
        }

        statements.push(
            createConstDeclaration(
                "ATTRIBUTES",
                createObjectLiteral(
                    sortedAttributes.map((attribute) => [
                        attribute.pid,
                        ts.factory.createIdentifier(
                            attributeNames.get(attribute.pid)!,
                        ),
                    ]),
                ),
                true,
            ),
        )

        statements.push(
            createConstDeclaration(
                "PROFILES",
                createObjectLiteral(
                    sortedProfiles.map((profile) => [
                        profile.pid,
                        renderProfile(profile, attributeNames, attributes),
                    ]),
                ),
                true,
            ),
        )

        return (
            statements
                .map((statement) =>
                    PRINTER.printNode(
                        ts.EmitHint.Unspecified,
                        statement,
                        SOURCE_FILE,
                    ),
                )
                .join("\n\n") + "\n"
        )
    }
}

function toCompleteGraph(
    graph: ReadOnlyFDOGraph,
): PublishedFDOGraph<CompleteFDORecord> {
    const completeGraph = new PublishedFDOGraph<CompleteFDORecord>()
    for (const record of graph.asArray()) {
        if (isComplete(record)) completeGraph.addRecord(record)
    }
    return completeGraph
}

function topologicalOrder(
    attributes: readonly AnyAttributeDef[],
    attributesByPid: ReadonlyMap<string, AnyAttributeDef>,
): AnyAttributeDef[] {
    const ordered: AnyAttributeDef[] = []
    const state = new Map<string, "visiting" | "done">()

    const visit = (attribute: AnyAttributeDef): void => {
        const currentState = state.get(attribute.pid)
        if (currentState === "done") return
        if (currentState === "visiting") {
            throw new Error(
                `Cannot generate code for circular attribute definition ${attribute.pid}`,
            )
        }
        state.set(attribute.pid, "visiting")
        for (const member of attributeMembers(attribute)) {
            if (member.pid === attribute.pid) continue
            const dependency = attributesByPid.get(member.pid)
            if (dependency !== undefined) visit(dependency)
        }
        state.set(attribute.pid, "done")
        ordered.push(attribute)
    }

    for (const attribute of attributes) visit(attribute)
    return ordered
}

type SyntaxDef = AttributeDefSyntax<
    string,
    CardinalityType,
    PrimitiveTypes,
    string | readonly string[] | undefined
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

function isSyntaxDef(attribute: DefaultAttributeDef): attribute is SyntaxDef {
    return attribute.defType === "syntax"
}

function isProfileRefDef(
    attribute: DefaultAttributeDef,
): attribute is ProfileRefDef {
    return attribute.defType === "profileRef"
}

function isAttrRefDef(attribute: DefaultAttributeDef): attribute is AttrRefDef {
    return attribute.defType === "attrRef"
}

function isCombinationDef(
    attribute: DefaultAttributeDef,
): attribute is CombinationDef {
    return attribute.defType === "combination"
}

function isUnionDef(attribute: DefaultAttributeDef): attribute is UnionDef {
    return attribute.defType === "union"
}

function isVocabularyDef(
    attribute: DefaultAttributeDef,
): attribute is VocabularyDef {
    return attribute.defType === "vocabulary"
}

function attributeMembers(attribute: AnyAttributeDef): DefaultAttributeDef[] {
    if (isCombinationDef(attribute)) {
        return attribute.allowedAttributesInCombination ?? []
    }
    if (isUnionDef(attribute)) {
        return attribute.allowedAttributesInUnion ?? []
    }
    return []
}

function renderAttribute(
    attribute: DefaultAttributeDef,
    attributeNames: ReadonlyMap<string, string>,
    attributesByPid: ReadonlyMap<string, AnyAttributeDef>,
): ts.CallExpression {
    const fields: Field[] = [
        ["pid", renderLiteral(attribute.pid)],
        ["name", renderLiteral(attribute.name)],
        ...optionalField("description", attribute.description),
        ["cardinality", renderLiteral(attribute.cardinality)],
        ...optionalField(
            "validationStrategyForCombination",
            attribute.validationStrategyForCombination,
        ),
    ]

    let maker: string
    if (isSyntaxDef(attribute)) {
        maker = "makeSyntax"
        fields.push(
            ...optionalField("primitiveDataType", attribute.primitiveDataType),
            ...optionalField("regex", attribute.regex),
            ...optionalField("numericInterval", attribute.numericInterval),
            ...optionalField("whitelist", attribute.whitelist),
            ...optionalField("blacklist", attribute.blacklist),
        )
    } else if (isProfileRefDef(attribute)) {
        maker = "makeProfileRef"
        fields.push(
            ...optionalField("allowedProfiles", attribute.allowedProfiles),
        )
    } else if (isAttrRefDef(attribute)) {
        maker = "makeAttrRef"
        fields.push(
            ...optionalField("allowedAttributes", attribute.allowedAttributes),
            ...optionalField("allowedPlainNames", attribute.allowedPlainNames),
        )
    } else if (isCombinationDef(attribute)) {
        maker = "makeCombination"
        if (attribute.allowedAttributesInCombination !== undefined) {
            fields.push([
                "allowedAttributesInCombination",
                renderMembers(
                    attribute.allowedAttributesInCombination,
                    attributeNames,
                    attributesByPid,
                ),
            ])
        }
    } else if (isUnionDef(attribute)) {
        maker = "makeUnion"
        if (attribute.allowedAttributesInUnion !== undefined) {
            fields.push([
                "allowedAttributesInUnion",
                renderMembers(
                    attribute.allowedAttributesInUnion,
                    attributeNames,
                    attributesByPid,
                ),
            ])
        }
    } else if (isVocabularyDef(attribute)) {
        maker = "makeVocabulary"
        fields.push(
            ["importVocabulary", renderLiteral(attribute.importVocabulary)],
            ...optionalField("SPARQLCheck", attribute.SPARQLCheck),
        )
    } else {
        maker = "makeBase"
    }

    return ts.factory.createCallExpression(
        ts.factory.createPropertyAccessExpression(
            ts.factory.createIdentifier("Attribute"),
            maker,
        ),
        undefined,
        [createObjectLiteral(fields)],
    )
}

function renderMembers(
    members: readonly DefaultAttributeDef[],
    attributeNames: ReadonlyMap<string, string>,
    attributesByPid: ReadonlyMap<string, AnyAttributeDef>,
): ts.ArrayLiteralExpression {
    return ts.factory.createArrayLiteralExpression(
        members.map((member) =>
            renderAttributeReference(member, attributeNames, attributesByPid),
        ),
        members.length > 0,
    )
}

function renderAttributeReference(
    attribute: DefaultAttributeDef,
    attributeNames: ReadonlyMap<string, string>,
    attributesByPid: ReadonlyMap<string, AnyAttributeDef>,
): ts.Expression {
    const name = attributeNames.get(attribute.pid)
    const canonical = attributesByPid.get(attribute.pid)
    if (name === undefined || canonical === undefined) {
        return renderAttribute(attribute, attributeNames, attributesByPid)
    }
    if (canonical.cardinality !== attribute.cardinality) {
        return ts.factory.createCallExpression(
            ts.factory.createPropertyAccessExpression(
                ts.factory.createIdentifier("Attribute"),
                "makeRefined",
            ),
            undefined,
            [
                ts.factory.createIdentifier(name),
                renderLiteral(attribute.cardinality),
            ],
        )
    }
    return ts.factory.createIdentifier(name)
}

function renderProfile(
    profile: DefaultProfileDef,
    attributeNames: ReadonlyMap<string, string>,
    attributesByPid: ReadonlyMap<string, AnyAttributeDef>,
): ts.CallExpression {
    const fields: Field[] = [
        ["pid", renderLiteral(profile.pid)],
        ["name", renderLiteral(profile.name)],
        ...optionalField("description", profile.description),
        ...optionalField("extends", profile.extends),
        ...optionalField(
            "denyAdditionalAttributes",
            profile.denyAdditionalAttributes,
        ),
        [
            "attributes",
            renderMembers(profile.attributes, attributeNames, attributesByPid),
        ],
    ]
    return ts.factory.createCallExpression(
        ts.factory.createPropertyAccessExpression(
            ts.factory.createIdentifier("Profile"),
            "make",
        ),
        undefined,
        [createObjectLiteral(fields)],
    )
}

type Field = readonly [string, ts.Expression]

function optionalField(name: string, value: unknown): Field[] {
    if (value === undefined) return []
    return [[name, renderLiteral(value)]]
}

function createObjectLiteral(
    fields: readonly Field[],
): ts.ObjectLiteralExpression {
    return ts.factory.createObjectLiteralExpression(
        fields.map(([name, value]) =>
            ts.factory.createPropertyAssignment(propertyName(name), value),
        ),
        fields.length > 0,
    )
}

function propertyName(name: string): ts.PropertyName {
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)
        ? ts.factory.createIdentifier(name)
        : ts.factory.createStringLiteral(name)
}

function renderLiteral(value: unknown): ts.Expression {
    if (value === null) return ts.factory.createNull()
    if (typeof value === "string") return ts.factory.createStringLiteral(value)
    if (typeof value === "number") {
        return value < 0
            ? ts.factory.createPrefixUnaryExpression(
                  ts.SyntaxKind.MinusToken,
                  ts.factory.createNumericLiteral(-value),
              )
            : ts.factory.createNumericLiteral(value)
    }
    if (typeof value === "boolean") {
        return value ? ts.factory.createTrue() : ts.factory.createFalse()
    }
    if (Array.isArray(value)) {
        return ts.factory.createArrayLiteralExpression(value.map(renderLiteral))
    }
    if (typeof value === "object") {
        return createObjectLiteral(
            Object.entries(value)
                .filter(([, entryValue]) => entryValue !== undefined)
                .map(([key, entryValue]): Field => [
                    key,
                    renderLiteral(entryValue),
                ]),
        )
    }
    throw new Error(`Cannot render value of type ${typeof value} as code`)
}

function createImportDeclaration(
    names: readonly string[],
): ts.ImportDeclaration {
    return ts.factory.createImportDeclaration(
        undefined,
        ts.factory.createImportClause(
            false,
            undefined,
            ts.factory.createNamedImports(
                names.map((name) =>
                    ts.factory.createImportSpecifier(
                        false,
                        undefined,
                        ts.factory.createIdentifier(name),
                    ),
                ),
            ),
        ),
        ts.factory.createStringLiteral("@fdo-sdk/primitives"),
    )
}

function createConstDeclaration(
    name: string,
    initializer: ts.Expression,
    exported = false,
): ts.VariableStatement {
    return ts.factory.createVariableStatement(
        exported
            ? [ts.factory.createModifier(ts.SyntaxKind.ExportKeyword)]
            : undefined,
        ts.factory.createVariableDeclarationList(
            [
                ts.factory.createVariableDeclaration(
                    ts.factory.createIdentifier(name),
                    undefined,
                    undefined,
                    initializer,
                ),
            ],
            ts.NodeFlags.Const,
        ),
    )
}
