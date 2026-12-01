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

/**
 * Add the `~type` property to the given object on the type layer
 * @param obj
 */
function withPhantomType<Type extends AttributeAnyType, Obj extends object>(
    obj: Obj,
): Obj & { "~type": Type } {
    return obj as Obj & { "~type": Type }
}

export const Attribute = {
    /**
     * Make an attribute with no specific value checking. The value of this
     * attribute is expected to be a string.
     * @param details
     * @see AttributeDef
     */
    makeBase<N extends string, Cardinality extends CardinalityType>(
        details: Simplify<
            Omit<AttributeDef<N, string, Cardinality>, "~type" | "defType">
        >,
    ): AttributeDef<N, string, Cardinality> {
        return withPhantomType({
            defType: "base",
            ...details,
        })
    },

    /**
     * Make a syntax attribute
     * @param details
     * @see AttributeDefSyntax
     */
    makeSyntax<
        N extends string,
        Cardinality extends CardinalityType,
        PrimitiveType extends "string" | "number" | "integer" | "boolean",
        Whitelist extends string | string[] | undefined = undefined,
    >(
        details: Simplify<
            Omit<
                AttributeDefSyntax<N, Cardinality, PrimitiveType, Whitelist>,
                "~type" | "defType"
            >
        >,
    ): AttributeDefSyntax<N, Cardinality, PrimitiveType, Whitelist> {
        return withPhantomType({
            defType: "syntax",
            ...details,
        })
    },

    /**
     * Make an attribute reference attribute
     * @param details
     * @see AttributeDefAttrRef
     */
    makeAttrRef<N extends string, Cardinality extends CardinalityType>(
        details: Simplify<
            Omit<AttributeDefAttrRef<N, Cardinality>, "~type" | "defType">
        >,
    ): AttributeDefAttrRef<N, Cardinality> {
        return withPhantomType({
            defType: "attrRef",
            ...details,
        })
    },

    /**
     * Make a profile reference attribute
     * @param details
     * @see AttributeDefProfileRef
     */
    makeProfileRef<N extends string, Cardinality extends CardinalityType>(
        details: Simplify<
            Omit<AttributeDefProfileRef<N, Cardinality>, "~type" | "defType">
        >,
    ): AttributeDefProfileRef<N, Cardinality> {
        return withPhantomType({
            defType: "profileRef",
            ...details,
        })
    },

    /**
     * Make a combination attribute consisting of multiple other attributes
     * @param details
     * @see AttributeDefCombination
     */
    makeCombination<
        N extends string,
        Cardinality extends CardinalityType,
        AttributesInComb extends AttributeDef<
            string,
            AttributeAnyType,
            CardinalityType
        >[],
        Type extends AttributeAnyType = Simplify<AttrsToObj<AttributesInComb>>,
    >(
        details: Simplify<
            Omit<
                AttributeDefCombination<N, Cardinality, AttributesInComb, Type>,
                "~type" | "defType"
            >
        >,
    ): AttributeDefCombination<N, Cardinality, AttributesInComb, Type> {
        return withPhantomType({
            defType: "combination",
            ...details,
        })
    },

    /**
     * Make an attribute that is the union of multiple other attributes
     * @param details
     * @see AttributeDefUnion
     */
    makeUnion<
        N extends string,
        Cardinality extends CardinalityType,
        AttributesInUnion extends AttributeDef<
            string,
            AttributeAnyType,
            CardinalityType
        >[],
        Type extends AttributeAnyType = AttributesInUnion[number]["~type"],
    >(
        details: Simplify<
            Omit<
                AttributeDefUnion<N, Cardinality, AttributesInUnion, Type>,
                "~type" | "defType"
            >
        >,
    ): AttributeDefUnion<N, Cardinality, AttributesInUnion, Type> {
        return withPhantomType({
            defType: "union",
            ...details,
        })
    },

    /**
     * Make a vocabulary attribute
     * @param details
     * @see AttributeDefVocabularyRef
     */
    makeVocabulary<N extends string, Cardinality extends CardinalityType>(
        details: Simplify<
            Omit<AttributeDefVocabularyRef<N, Cardinality>, "~type" | "defType">
        >,
    ): AttributeDefVocabularyRef<N, Cardinality> {
        return withPhantomType({
            defType: "vocabulary",
            ...details,
        })
    },

    /**
     * Make a refined version of an existing attribute, where the cardinality
     * is changed.
     * @param attribute
     * @param newCardinality
     */
    makeRefined<
        A extends AttributeDef<string, AttributeAnyType, CardinalityType>,
        NewCardinality extends CardinalityType,
    >(
        attribute: A,
        newCardinality: NewCardinality,
    ): AttributeDef<A["name"], A["~type"], NewCardinality> {
        return {
            ...attribute,
            cardinality: newCardinality,
        }
    },
}
