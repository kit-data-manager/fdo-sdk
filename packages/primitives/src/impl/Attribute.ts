import type {
    AttributeDef,
    AttributeDefAttrRef,
    AttributeDefBase,
    AttributeDefCombination,
    AttributeDefProfileRef,
    AttributeDefSyntax,
    AttributeDefUnion,
    AttributeDefVocabularyRef,
    AttributeType,
    AttrsToObj,
    CardinalityType,
} from "../interfaces/index.js"
import type { Simplify } from "../types.js"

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
    ): AttributeDefBase<N, string, Cardinality> {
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
        const Whitelist extends string | readonly string[] | undefined =
            undefined,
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
            AttributeType,
            CardinalityType
        >[],
        Type extends AttributeType = Simplify<AttrsToObj<AttributesInComb>> &
            Record<string, AttributeType | AttributeType[]>,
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
            AttributeType,
            CardinalityType
        >[],
        Type extends AttributeType = AttributesInUnion[number]["~type"],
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
        A extends AttributeDef<string, AttributeType, CardinalityType>,
        NewCardinality extends CardinalityType,
    >(
        attribute: A,
        newCardinality: NewCardinality,
    ): Omit<A, "cardinality"> &
        Pick<
            AttributeDef<A["name"], A["~type"], NewCardinality>,
            "cardinality"
        > {
        return {
            ...attribute,
            cardinality: newCardinality,
        }
    },
}

/**
 * Add the `~type` property to the given object on the type layer
 * @param obj
 */
function withPhantomType<Type extends AttributeType, Obj extends object>(
    obj: Obj,
): Obj & { "~type": Type } {
    return obj as Obj & { "~type": Type }
}
