import type { PID, ReferenceMarker } from "../types.js"

export type AttributeDefTypes =
    | "base"
    | "syntax"
    | "profileRef"
    | "attrRef"
    | "combination"
    | "union"
    | "vocabulary"

export type CardinalityType = `${number}..${number | "*"}`

export type AttributeAnyType =
    string | boolean | number | Record<string, unknown>

/**
 * Base interface for an attribute definition that all attribute definitions
 * must extend. An attribute has a name (N), allowed value types (Type) and a
 * cardinality (Cardinality, either "0..1", "1..1", "1..*", "0..*")
 */
export interface AttributeDef<
    N extends string,
    Type extends AttributeAnyType,
    Cardinality extends CardinalityType,
> {
    readonly defType: AttributeDefTypes
    readonly "~type": Type
    readonly pid: PID
    readonly name: N
    readonly cardinality: Cardinality
    readonly description?: string | string[]
    readonly validationStrategyForCombination?: "anyof" | "allof"
}

/**
 * Default type signature for an attribute definition, can be used to express
 * any attribute
 */
export type DefaultAttributeDef = AttributeDef<
    string,
    AttributeAnyType,
    CardinalityType
>

type PrimitiveValue<
    PrimitiveType extends "string" | "number" | "integer" | "boolean",
> = PrimitiveType extends "string"
    ? string | ReferenceMarker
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
type SyntaxValueType<
    PrimitiveType extends "string" | "number" | "integer" | "boolean",
    Whitelist,
> = [Whitelist] extends [undefined] // only undefined extends undefined
    ? PrimitiveValue<PrimitiveType>
    : Whitelist extends string | string[]
      ? Whitelist extends string[]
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
    PrimitiveType extends "string" | "number" | "integer" | "boolean",
    Whitelist extends string | string[] | undefined = undefined,
> extends AttributeDef<
    N,
    SyntaxValueType<PrimitiveType, Whitelist>,
    Cardinality
> {
    readonly defType: "syntax"
    readonly primitiveDataType?: PrimitiveType
    readonly regex?: string
    readonly numericInterval?: `${"[" | "("}${number}, ${number}${"]" | ")"}`
    readonly whitelist?: Whitelist
    readonly blacklist?: string | string[]
}

/**
 * This interface defines an attribute whose value is a reference to another
 * FDO Record. It may restrict which profiles the referenced FDO Record must
 * be conforming to.
 */
export interface AttributeDefProfileRef<
    N extends string,
    Cardinality extends CardinalityType,
> extends AttributeDef<N, ReferenceMarker | string, Cardinality> {
    readonly defType: "profileRef"
    readonly allowedProfiles?: string | string[]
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
    readonly allowedAttributes?: string | string[]
    readonly allowedPlainNames?: string | string[]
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
        AttributeAnyType,
        CardinalityType
    >[],
    Type extends AttributeAnyType = Simplify<AttrsToObj<AttributesInComb>>,
> extends AttributeDef<N, Type, Cardinality> {
    readonly defType: "combination"
    readonly allowedAttributesInCombination?: AttributesInComb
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
        AttributeAnyType,
        CardinalityType
    >[],
    Type extends AttributeAnyType = AttributesInUnion[number]["~type"],
> extends AttributeDef<N, Type, Cardinality> {
    readonly defType: "union"
    readonly allowedAttributesInUnion?: AttributesInUnion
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
    readonly SPARQLCheck?: string
}

export type RequiredAttr<A> = A extends OptionalAttr<A> ? never : A
export type MultiValueAttr<A> = A extends SingleValueAttr<A> ? never : A
export type SingleValueAttr<A> =
    A extends AttributeDef<string, AttributeAnyType, `${number}..1`> ? A : never
export type OptionalAttr<A> =
    A extends AttributeDef<string, AttributeAnyType, `0..${number | "*"}`>
        ? A
        : never
export type AttrTypeWithCardinality<
    A extends AttributeDef<string, AttributeAnyType, CardinalityType>,
> = A extends MultiValueAttr<A> ? A["~type"] | A["~type"][] : A["~type"]

/**
 * @internal
 * Turns an array of attribute definitions into an object in the form
 * <key: attribute name>: <value: attribute value type with cardinality>
 */
export type AttrsToObj<
    AttributeList extends readonly AttributeDef<
        string,
        AttributeAnyType,
        CardinalityType
    >[],
> = {
    [
        Attribute in RequiredAttr<AttributeList[number]> as Attribute["name"]
    ]: AttrTypeWithCardinality<Attribute>
} & {
    [
        Attribute in OptionalAttr<AttributeList[number]> as Attribute["name"]
    ]+?: AttrTypeWithCardinality<Attribute>
}

export type Simplify<T> = { [K in keyof T]: T[K] } & {}
