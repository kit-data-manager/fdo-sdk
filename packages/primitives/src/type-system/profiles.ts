import {
    AllowedAttributeInAttrRefAttribute,
    AllowedAttributeInCombinationAttribute,
    AllowedAttributeInUnionAttribute,
    AllowedPlainNameInAttrRefAttribute,
    AllowedProfileInProfileRefAttribute,
    AttributeAttribute,
    BlacklistAttribute,
    CardinalityAttribute,
    ContactAttribute,
    DataAttribute,
    DenyAdditionalAttributesAttribute,
    DescriptionAttribute,
    ExtendsAttribute,
    ImportVocabularyAttribute,
    LandingPageAttribute,
    NameAttribute,
    NumericIntervalAttribute,
    PrimitiveDataTypeAttribute,
    ProfileAttribute,
    RegexAttribute,
    SPARQLCheckAttribute,
    TypeAttribute,
    ValidationStrategyForCombinationAttribute,
    VocabularyFormatAttribute,
    VocabularyPrefixAttribute,
    WhitelistAttribute,
} from "./attributes.js"
import { Profile } from "../impl/Profile.js"
import { Attribute } from "../impl/Attribute.js"

/**
 * This FDO defines the root profile. Any FDO must be valid against the root
 * profile. The root profile requires three attributes: 0.FDO/Type,
 * 0.FDO/Profile, 0.FDO/Data. These three attributes must be used in any FDO.
 * The root profile can and should be extended by other profiles.
 */
export const RootProfile = Profile.make({
    pid: "0.FDO/Root",
    attributes: [TypeAttribute, ProfileAttribute, DataAttribute],
    name: "FDO_root_profile",
    description:
        "This FDO defines the root profile. Any FDO must be valid against the root profile. The root profile requires three attributes: 0.FDO/Type, 0.FDO/Profile, 0.FDO/Data. These three attributes must be used in any FDO. The root profile can and should be extended by other profiles.",
})

/**
 * The profile that validates any other profile, including itself. Any FDO
 * profile must be valid against this profile.
 */
export const ProfileDefProfile = Profile.makeExtends(
    {
        pid: "0.FDO/ProfileDef",
        attributes: [
            DescriptionAttribute,
            NameAttribute,
            DenyAdditionalAttributesAttribute,
            ExtendsAttribute,
            AttributeAttribute,
        ],
        name: "FDO_profile_definition",
        description:
            "This FDO defines the profile definition profile. It is the profile that validates any other profile, including itself. It is the template for defining new FDO profiles. Any FDO profile must be valid against this profile.",
    },
    [RootProfile],
)

/**
 * The base template to define new attributes. It is extended by five different
 * templates: 0.FDO/AttributeDefSyntax, 0.FDO/AttributeDefComb,
 * 0.FDO/AttributeDefUnion, 0.FDO/AttributeDefProfileRef and
 * 0.FDO/AttributeDefAttrRef.
 */
export const AttributeDefProfile = Profile.makeExtends(
    {
        pid: "0.FDO/AttributeDef",
        attributes: [
            NameAttribute,
            DescriptionAttribute,
            CardinalityAttribute,
            ValidationStrategyForCombinationAttribute,
        ],
        name: "FDO_attribute_definition_profile",
        description:
            "This FDO profile is the base template to define new attributes. It is extended by five different templates: 0.FDO/AttributeDefSyntax, 0.FDO/AttributeDefComb, 0.FDO/AttributeDefUnion, 0.FDO/AttributeDefProfileRef, and 0.FDO/AttributeDefAttrRef. Each of those templates can be instantiated to define new attributes based on certain validation rules. An attribute that only instantiates 0.FDO/AttributeDef (and none of the extending templates) is validated to be a string.",
    },
    [RootProfile],
)

/**
 * The template to define new basic attributes (i.e., attributes that are based
 * on syntactically validatable expressions).
 */
export const AttributeDefSyntaxProfile = Profile.makeExtends(
    {
        pid: "0.FDO/AttributeDefSyntax",
        attributes: [
            RegexAttribute,
            NumericIntervalAttribute,
            WhitelistAttribute,
            BlacklistAttribute,
            PrimitiveDataTypeAttribute,
        ],
        name: "FDO_attribute_definition_profile_for_syntax",
        description:
            "This profile is the template to define new basic attributes (i.e., attributes that are based on syntactically validatable expressions).",
    },
    [AttributeDefProfile],
)

/**
 * The template to define a new attribute that uses the profile referencing
 * mechanism.
 */
export const AttributeDefProfileRefProfile = Profile.makeExtends(
    {
        pid: "0.FDO/AttributeDefProfileRef",
        attributes: [AllowedProfileInProfileRefAttribute],
        name: "FDO_attribute_definition_profile_for_profile_referencing",
        description:
            "This profile is the template to define a new attribute that uses the profile referencing mechanism.",
    },
    [AttributeDefProfile],
)

/**
 * The template to define a new attribute that uses the attribute referencing
 * mechanism.
 */
export const AttributeDefAttrRefProfile = Profile.makeExtends(
    {
        pid: "0.FDO/AttributeDefAttrRef",
        attributes: [
            AllowedAttributeInAttrRefAttribute,
            AllowedPlainNameInAttrRefAttribute,
        ],
        name: "FDO_attribute_definition_profile_for_attribute_referencing",
        description:
            "This profile is the template to define a new attribute that uses the attribute referencing mechanism.",
    },
    [AttributeDefProfile],
)

/**
 * The template to define a new attribute that is an inline combination of
 * existing attributes.
 */
export const AttributeDefCombProfile = Profile.makeExtends(
    {
        pid: "0.FDO/AttributeDefComb",
        attributes: [AllowedAttributeInCombinationAttribute],
        name: "FDO_attribute_definition_profile_for_inline_combination",
        description:
            "This profile is the template to define a new attribute that is an inline combination of existing attributes.",
    },
    [AttributeDefProfile],
)

/**
 * The template to define a new attribute that is a union of existing
 * attributes.
 */
export const AttributeDefUnionProfile = Profile.makeExtends(
    {
        pid: "0.FDO/AttributeDefUnion",
        attributes: [AllowedAttributeInUnionAttribute],
        name: "FDO_attribute_definition_profile_for_union",
        description:
            "This profile is the template to define a new attribute that is a union of existing attributes.",
    },
    [AttributeDefProfile],
)

/**
 * The template to define a new attribute that uses the external vocabulary
 * referencing mechanism.
 */
export const AttributeDefVocabularyRefProfile = Profile.makeExtends(
    {
        pid: "0.FDO/AttributeDefVocabularyRef",
        attributes: [
            Attribute.makeRefined(ImportVocabularyAttribute, "1..1"),
            SPARQLCheckAttribute,
        ],
        name: "FDO_attribute_definition_profile_for_external_vocabulary_referencing",
        description:
            "This profile is the template to define a new attribute that uses the external vocabulary referencing mechanism.",
    },
    [AttributeDefProfile],
)

/**
 * Specifies how to describe vocabularies such that they can be imported into
 * an FDO.
 */
export const VocabularyDefProfile = Profile.makeExtends(
    {
        pid: "0.FDO/VocabularyDef",
        attributes: [
            NameAttribute,
            DescriptionAttribute,
            VocabularyPrefixAttribute,
            LandingPageAttribute,
            SPARQLCheckAttribute,
            VocabularyFormatAttribute,
            ContactAttribute,
        ],
        name: "FDO_vocabulary_defintion_profile",
        description:
            "This profile specifies how to describe vocabularies such that they can be imported into an FDO.",
    },
    [RootProfile],
)

export const CoreProfiles = {
    RootProfile,
    ProfileDefProfile,
    AttributeDefProfile,
    AttributeDefSyntaxProfile,
    AttributeDefProfileRefProfile,
    AttributeDefAttrRefProfile,
    AttributeDefCombProfile,
    AttributeDefUnionProfile,
    AttributeDefVocabularyRefProfile,
    VocabularyDefProfile,
}
