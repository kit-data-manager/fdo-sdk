import type { PID, Simplify } from "../types.js"

export type AttributeDefTypes =
    | "base"
    | "syntax"
    | "profileRef"
    | "attrRef"
    | "combination"
    | "union"
    | "vocabulary"

export type CardinalityType = `${number}..${number | "*"}`

/**
 * A value that can be stored as an attribute value or nested inside an
 * attribute object value. Restricted to a JSON-compatible subset (e.g. no
 * symbols) because records are serialized with structuredClone and
 * JSON.stringify
 */
export type NestedAttributeType =
    | string
    | number
    | boolean
    | NestedAttributeType[]
    | { [key: string]: NestedAttributeType }

export type AttributeType =
    string | boolean | number | Record<string, NestedAttributeType>

export type AnyAttributeDef =
    | AttributeDefBase<string, AttributeType, CardinalityType>
    | AttributeDefSyntax<
          string,
          CardinalityType,
          PrimitiveTypes,
          string | readonly string[] | undefined
      >
    | AttributeDefProfileRef<string, CardinalityType>
    | AttributeDefAttrRef<string, CardinalityType>
    | AttributeDefCombination<
          string,
          CardinalityType,
          AttributeDef<string, AttributeType, CardinalityType>[]
      >
    | AttributeDefUnion<
          string,
          CardinalityType,
          AttributeDef<string, AttributeType, CardinalityType>[]
      >
    | AttributeDefVocabularyRef<string, CardinalityType>

export interface AttributeDef<
    N extends string,
    Type extends AttributeType,
    Cardinality extends CardinalityType,
> {
    readonly defType: AttributeDefTypes
    readonly "~type": Type
    readonly pid: PID
    readonly name: N
    readonly cardinality: Cardinality
    readonly description?: string | string[] | undefined
    readonly validationStrategyForCombination?: "anyof" | "allof" | undefined
}

/**
 * Base interface for an attribute definition that all attribute definitions
 * must extend. An attribute has a name (N), allowed value types (Type) and a
 * cardinality (Cardinality, either "0..1", "1..1", "1..*", "0..*")
 */
export interface AttributeDefBase<
    N extends string,
    Type extends AttributeType,
    Cardinality extends CardinalityType,
> extends AttributeDef<N, Type, Cardinality> {
    readonly defType: "base"
}

/**
 * Default type signature for an attribute definition, can be used to express
 * any attribute
 */
export type DefaultAttributeDef = AttributeDef<
    string,
    AttributeType,
    CardinalityType
>

export type PrimitiveTypes = "string" | "number" | "integer" | "boolean"

type PrimitiveValue<PrimitiveType extends PrimitiveTypes> =
    PrimitiveType extends "string"
        ? string
        : PrimitiveType extends "number"
          ? number
          : PrimitiveType extends "integer"
            ? number
            : PrimitiveType extends "boolean"
              ? boolean
              : string

/**
 * The value type of a syntax attribute: the primitive type, narrowed to the
 * whitelist values when a whitelist is given. The `[Whitelist] extends
 * [undefined]` guard exists because under `strictNullChecks: false` (the
 * playground's language service) `undefined extends string[]` is true, which
 * would otherwise index into `undefined` and collapse the whole conditional
 * to `unknown`, breaking assignability to the attribute base types.
 */
type SyntaxValueType<PrimitiveType extends PrimitiveTypes, Whitelist> = [
    Whitelist,
] extends [undefined] // only undefined extends undefined
    ? PrimitiveValue<PrimitiveType>
    : Whitelist extends string | readonly string[]
      ? Whitelist extends readonly string[]
          ? Whitelist[number]
          : Whitelist
      : PrimitiveValue<PrimitiveType>

/**
 * This interface defines an attribute whose value dictates a specific syntax.
 * It has a specific primitive type (string, number, integer, boolean) and
 * can specify a whitelist, blacklist, regex or a numeric interval.
 *
 * In case of a string, the numeric interval describes the length of the string.
 */
export interface AttributeDefSyntax<
    N extends string,
    Cardinality extends CardinalityType,
    PrimitiveType extends PrimitiveTypes,
    Whitelist extends string | readonly string[] | undefined = undefined,
> extends AttributeDef<
    N,
    SyntaxValueType<PrimitiveType, Whitelist>,
    Cardinality
> {
    readonly defType: "syntax"
    readonly primitiveDataType: PrimitiveType
    readonly regex?: string | undefined
    readonly numericInterval?:
        `${"[" | "("}${number}, ${number}${"]" | ")"}` | undefined
    readonly whitelist?: Whitelist | undefined
    readonly blacklist?: string | string[] | undefined
}

/**
 * This interface defines an attribute whose value is a reference to another
 * FDO Record. It may restrict which profiles the referenced FDO Record must
 * be conforming to.
 */
export interface AttributeDefProfileRef<
    N extends string,
    Cardinality extends CardinalityType,
> extends AttributeDef<N, string, Cardinality> {
    readonly defType: "profileRef"
    readonly allowedProfiles?: string | string[] | undefined
}

/**
 * This interface defines an attribute whose value is the PID of another
 * attribute. The reference attribute must also be present on the same record
 * where this attribute is present.
 */
export interface AttributeDefAttrRef<
    N extends string,
    Cardinality extends CardinalityType,
> extends AttributeDef<N, string, Cardinality> {
    readonly defType: "attrRef"
    readonly allowedAttributes?: string | string[] | undefined
    readonly allowedPlainNames?: string | string[] | undefined
}

/**
 * This interface defines an attribute that is a combination of two or more
 * other attributes. The value of such a combination attribute is a
 * JSON Object in the <key: Attribute PID>: <value: Attribute Value> form.
 */
export interface AttributeDefCombination<
    N extends string,
    Cardinality extends CardinalityType,
    AttributesInComb extends AttributeDef<
        string,
        AttributeType,
        CardinalityType
    >[],
    Type extends AttributeType = Simplify<AttrsToObj<AttributesInComb>> &
        Record<string, AttributeType | AttributeType[]>,
> extends AttributeDef<N, Type, Cardinality> {
    readonly defType: "combination"
    readonly allowedAttributesInCombination?: AttributesInComb | undefined
}

/**
 * This interface defines an attribute that is a union of two or more
 * other attributes. Allowed values of this attribute are a union
 * of the types of attributes in the union.
 */
export interface AttributeDefUnion<
    N extends string,
    Cardinality extends CardinalityType,
    AttributesInUnion extends AttributeDef<
        string,
        AttributeType,
        CardinalityType
    >[],
    Type extends AttributeType = AttributesInUnion[number]["~type"],
> extends AttributeDef<N, Type, Cardinality> {
    readonly defType: "union"
    readonly allowedAttributesInUnion?: AttributesInUnion | undefined
}

/**
 * This interface defines an attribute whose values must come from a specific
 * vocabulary.
 */
export interface AttributeDefVocabularyRef<
    N extends string,
    Cardinality extends CardinalityType,
> extends AttributeDef<N, string, Cardinality> {
    readonly defType: "vocabulary"
    readonly importVocabulary: PID
    readonly SPARQLCheck?: string | undefined
}

type RequiredAttr<A> = A extends OptionalAttr<A> ? never : A
type MultiValueAttr<A> = A extends SingleValueAttr<A> ? never : A
type SingleValueAttr<A> =
    A extends AttributeDef<string, AttributeType, `${number}..1`> ? A : never
type OptionalAttr<A> =
    A extends AttributeDef<string, AttributeType, `0..${number | "*"}`>
        ? A
        : never
export type AttrTypeWithCardinality<
    A extends AttributeDef<string, AttributeType, CardinalityType>,
    // Whether to allow undefined as a value for optional types
    AllowOptional extends boolean = false,
> =
    A extends MultiValueAttr<A>
        ? | A["~type"]
          | A["~type"][]
          | (A extends OptionalAttr<A>
                ? AllowOptional extends true
                    ? undefined
                    : never
                : never)
        : | A["~type"]
          | (A extends OptionalAttr<A>
                ? AllowOptional extends true
                    ? undefined
                    : never
                : never)

type FilterRootTypes<A> =
    A extends AttributeDef<
        "FDO_type" | "FDO_data" | "FDO_profile",
        AttributeType,
        CardinalityType
    >
        ? never
        : A

type RootAttrType<A> =
    A extends AttributeDef<
        "FDO_type" | "FDO_data" | "FDO_profile",
        AttributeType,
        CardinalityType
    >
        ? A
        : never

/**
 * @internal
 * Turns an array of attribute definitions into an object in the form
 * <key: attribute name>: <value: attribute value type with cardinality>
 */
export type AttrsToObj<
    AttributeList extends readonly AttributeDef<
        string,
        AttributeType,
        CardinalityType
    >[],
> = {
    [
        Attribute in FilterRootTypes<
            RequiredAttr<AttributeList[number]>
        > as Attribute["name"]
    ]: AttrTypeWithCardinality<Attribute>
} & {
    [
        Attribute in
            | OptionalAttr<AttributeList[number]>
            | RootAttrType<AttributeList[number]> as Attribute["name"]
    ]+?: AttrTypeWithCardinality<Attribute> | undefined
}
