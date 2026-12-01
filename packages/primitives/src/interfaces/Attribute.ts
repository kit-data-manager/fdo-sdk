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

export type DefaultAttributeDef = AttributeDef<
    string,
    AttributeAnyType,
    CardinalityType
>

export interface AttributeDefSyntax<
    N extends string,
    Cardinality extends CardinalityType,
    PrimitiveType extends "string" | "number" | "integer" | "boolean",
    Whitelist extends string | string[] | undefined = undefined,
> extends AttributeDef<
    N,
    Whitelist extends string | string[]
        ? Whitelist extends string[]
            ? Whitelist[number]
            : Whitelist
        : PrimitiveType extends "string"
          ? string
          : PrimitiveType extends "number"
            ? number
            : PrimitiveType extends "integer"
              ? number
              : PrimitiveType extends "boolean"
                ? boolean
                : string,
    Cardinality
> {
    readonly defType: "syntax"
    readonly primitiveDataType?: PrimitiveType
    readonly regex?: string
    readonly numericInterval?: `${"[" | "("}${number}, ${number}${"]" | ")"}`
    readonly whitelist?: Whitelist
    readonly blacklist?: string | string[]
}

export interface AttributeDefProfileRef<
    N extends string,
    Cardinality extends CardinalityType,
> extends AttributeDef<N, ReferenceMarker | string, Cardinality> {
    readonly defType: "profileRef"
    readonly allowedProfiles?: string | string[]
}

export interface AttributeDefAttrRef<
    N extends string,
    Cardinality extends CardinalityType,
> extends AttributeDef<N, string, Cardinality> {
    readonly defType: "attrRef"
    readonly allowedAttributes?: string | string[]
    readonly allowedPlainNames?: string | string[]
}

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

function withPhantomType<Type extends AttributeAnyType, Obj extends object>(
    obj: Obj,
): Obj & { "~type": Type } {
    return obj as Obj & { "~type": Type }
}

export const Attribute = {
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
