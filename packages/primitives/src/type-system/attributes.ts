//                        v--------------------v Do not shorten! Will lead to cyclic imports!
import { Attribute } from "../impl/Attribute.js"

//
// Attributes of the root profile
//

export const TypeAttribute = Attribute.makeAttrRef({
    name: "FDO_type",
    pid: "0.FDO/Type",
    description:
        "The FDO type gives a hint to a machine how the identified resource may be processed. It points to the attribute that further specifies the FDO type.",
    cardinality: "1..*",
})

export const ProfileAttribute = Attribute.makeProfileRef({
    name: "FDO_profile",
    pid: "0.FDO/Profile",
    description:
        "This attribute points to a FDO profile. The FDO profile is a template for any FDO record instantiating this profile.",
    cardinality: "1..*",
    allowedProfiles: "0.FDO/ProfileDef",
})

export const MetadataAttribute = Attribute.makeAttrRef({
    name: "FDO_metadata",
    pid: "0.FDO/Metadata",
    description:
        "The 0.FDO/Metadata attribute is the entry point to find metadata files associated with an FDO.",
    cardinality: "0..*",
})

export const DataAsSelfAttribute = Attribute.makeSyntax({
    name: "FDO_data_as_self",
    pid: "0.FDO/DataAsSelf",
    description:
        'If identified resource is physical or conceptual, the string "self" is used as the value of 0.FDO/Data.',
    cardinality: "0..1",
    primitiveDataType: "string",
    whitelist: "self",
})

export const DataAsAttrRef = Attribute.makeAttrRef({
    name: "FDO_data_as_attr_ref",
    pid: "0.FDO/DataAsAttrRef",
    cardinality: "0..*",
    description:
        "If the identified resource it digital, 0.FDO/Data points to the attribute that references the digital resource.",
})

export const DataAttribute = Attribute.makeUnion({
    name: "FDO_data",
    pid: "0.FDO/Data",
    description:
        'The 0.FDO/Data attribute is the entry point to find the data associated with an FDO. If the identified resource is physical or conceptual, the string "self" is used. If the resource it digital, 0.FDO/Data points to the Attribute that references the digital resource.',
    cardinality: "1..*",
    allowedAttributesInUnion: [DataAsSelfAttribute, DataAsAttrRef],
})

//
// Attributes to define semantics of attributes
//

export const NameAttribute = Attribute.makeSyntax({
    name: "FDO_resource_name",
    pid: "0.FDO/Name",
    description: "A localized human-readable name for the identified resource",
    cardinality: "1..*",
    primitiveDataType: "string",
})

export const DescriptionAttribute = Attribute.makeSyntax({
    name: "FDO_resource_description",
    pid: "0.FDO/Description",
    description:
        "A localized human-readable description for the identified resource",
    cardinality: "0..*",
    primitiveDataType: "string",
})

export const CardinalityAttribute = Attribute.makeSyntax({
    name: "FDO_cardinality",
    pid: "0.FDO/Cardinality",
    description:
        "Obligation and repeatability of the given attribute in an FDO record that uses this attribute.",
    cardinality: "1..1",
    primitiveDataType: "string",
    regex: String.raw`^(\d+)(\.\.(\d+|\*))?$`,
})

//
// Attributes to define syntax of attributes
//

export const PrimitiveDataTypeAttribute = Attribute.makeSyntax({
    name: "FDO_primitive_data_type",
    pid: "0.FDO/PrimitiveDataType",
    description:
        "A basic classification of which type of value an attribute is allowed to take on.",
    cardinality: "1..1",
    primitiveDataType: "string",
    whitelist: ["string", "number", "integer", "boolean"],
})

export const RegexAttribute = Attribute.makeSyntax({
    name: "FDO_regular_expression",
    pid: "0.FDO/Regex",
    description: "A string defining a regular expression",
    cardinality: "0..1",
    primitiveDataType: "string",
})

export const NumericIntervalAttribute = Attribute.makeSyntax({
    name: "FDO_numeric_interval",
    pid: "0.FDO/NumericInterval",
    description:
        "A numeric interval of the form (a,b) (a,b] [a,b) or [a,b]. A square bracket means including the boundary, round bracket means excluding the boundary. a and b are decimal numbers. For strings, the range defines the length of the string. For numbers, the range is the interval in which the number must lie.",
    cardinality: "0..1",
    primitiveDataType: "string",
    regex: String.raw`^\s*(?:\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]|\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)|\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)|\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\])\s*$`,
})

export const WhitelistAttribute = Attribute.makeSyntax({
    name: "FDO_whitelist",
    pid: "0.FDO/Whitelist",
    description:
        "An exhaustive enumeration of values (strings) to accept. Other values are rejected.",
    cardinality: "0..*",
    primitiveDataType: "string",
})

export const BlacklistAttribute = Attribute.makeSyntax({
    name: "FDO_blacklist",
    pid: "0.FDO/Blacklist",
    description: "A non-exhaustive enumeration of values (strings) to reject.",
    cardinality: "0..*",
    primitiveDataType: "string",
})

//
// Attributes for attribute referencing and profile referencing
//

const attributeDefinitionProfilePids = [
    "0.FDO/AttributeDef",
    "0.FDO/AttributeDefSyntax",
    "0.FDO/AttributeDefUnion",
    "0.FDO/AttributeDefComb",
    "0.FDO/AttributeDefAttrRef",
    "0.FDO/AttributeDefProfileRef",
]

export const AllowedAttributeInAttrRefAttribute = Attribute.makeProfileRef({
    name: "FDO_allowed_attribute_in_attr_ref",
    pid: "0.FDO/AllowedAttributeInAttrRef",
    description:
        "An attribute definition PID that is allowed as the value of an attribute that uses attribute referencing.",
    cardinality: "0..*",
    allowedProfiles: attributeDefinitionProfilePids,
})

export const AllowedPlainNameInAttrRefAttribute = Attribute.makeSyntax({
    name: "FDO_allowed_plain_name_in_attr_ref",
    pid: "0.FDO/AllowedPlainNameInAttrRef",
    description:
        "A plain name that is allowed as the value of an attribute that uses attribute referencing.",
    cardinality: "0..*",
    primitiveDataType: "string",
})

export const AllowedProfileInProfileRefAttribute = Attribute.makeProfileRef({
    name: "FDO_allowed_profile_in_profile_ref",
    pid: "0.FDO/AllowedProfileInProfileRef",
    description:
        "PID of a profile that is allowed as the value of an attribute that uses profile referencing.",
    cardinality: "0..*",
    allowedProfiles: "0.FDO/ProfileDef",
})

export const ImportVocabularyAttribute = Attribute.makeProfileRef({
    name: "FDO_vocabulary_import",
    pid: "0.FDO/ImportVocabulary",
    description: "The value references an FDO representing a vocabulary.",
    cardinality: "0..*",
    allowedProfiles: "0.FDO/VocabularyDef",
})

//
// Attributes for unions and inline combinations
//

export const BasicAttribute = Attribute.makeProfileRef({
    pid: "0.FDO/BasicAttribute",
    name: "FDO_basic_attribute",
    description:
        "A reference (PID) to an FDO attribute. Used in profiles, unions and inline combinations to specify which attributes must be in FDOs.",
    cardinality: "0..*",
    allowedProfiles: attributeDefinitionProfilePids,
})

export const RefinedAttribute = Attribute.makeCombination({
    pid: "0.FDO/RefinedAttribute",
    name: "FDO_refined_attribute",
    description:
        "An attribute that is refined in a new context. The value is a combination of an attribute and a localized cardinality adapted to the new context.",
    cardinality: "0..*",
    allowedAttributesInCombination: [
        Attribute.makeRefined(BasicAttribute, "1..1"),
        CardinalityAttribute,
    ],
})

export const AllowedAttributeInCombinationAttribute = Attribute.makeUnion({
    name: "FDO_allowed_attribute_in_combination",
    pid: "0.FDO/AllowedAttributeInCombination",
    description:
        "An attribute that is part of an inline combination. The value is either a reference to an attribute, or a combination of an attribute and a localized cardinality.",
    cardinality: "0..*",
    allowedAttributesInUnion: [BasicAttribute, RefinedAttribute],
})

export const AllowedAttributeInUnionAttribute = Attribute.makeProfileRef({
    name: "FDO_allowed_attribute_in_union",
    pid: "0.FDO/AllowedAttributeInUnion",
    description:
        "An attribute that is part of a union. The value is either a reference to an attribute, or a combination of an attribute and a localized cardinality.",
    cardinality: "0..*",
    allowedProfiles: attributeDefinitionProfilePids,
})

//
// Attributes to define profiles
//

export const AttributeAttribute = Attribute.makeUnion({
    pid: "0.FDO/Attribute",
    name: "FDO_attribute",
    description:
        "The attributes that are required by this profile. One can either use an attribute as it is, or refine it to adapt it to the given context by providing a localized cardinality.",
    cardinality: "0..*",
    allowedAttributesInUnion: [BasicAttribute, RefinedAttribute],
})

export const DenyAdditionalAttributesAttribute = Attribute.makeSyntax({
    name: "FDO_prohibition_of_additional_attributes",
    pid: "0.FDO/DenyAdditionalAttributes",
    description:
        "If this attribute is not set or has a false value, additional attributes are allowed (recommended value)",
    cardinality: "0..1",
    primitiveDataType: "boolean",
})

export const ExtendsAttribute = Attribute.makeProfileRef({
    name: "FDO_extends_profile",
    pid: "0.FDO/ExtendsProfile",
    description:
        "Reference to another profile that is extended by this profile.",
    cardinality: "0..*",
    allowedProfiles: "0.FDO/ProfileDef",
})

export const ValidationStrategyForCombinationAttribute = Attribute.makeSyntax({
    name: "FDO_validation_strategy_for_combination",
    pid: "0.FDO/ValidationStrategyForCombination",
    description:
        "An attribute can use several validation mechanisms simultaneously. Which validation mechanism applies depends on the profile(s) used by the attribute definition: 0.FDO/AttributeDefSyntax, 0.FDO/AttributeDefComb, 0.FDO/AttributeDefUnion, 0.FDO/AttributeDefProfileRef, and 0.FDO/AttributeDefAttrRef. If several of these profiles are used by one attribute definition, 0.FDO/ValidationStrategyForCombination determines whether at least one validation mechanism must apply (anyof), or all of them (allof). The default is allof, in which case the attribute can be omitted.",
    cardinality: "0..1",
    primitiveDataType: "string",
    whitelist: ["anyof", "allof"],
})

//
// Attributes used for external vocabulary referencing
//

export const VocabularyPrefixAttribute = Attribute.makeSyntax({
    name: "FDO_vocabulary_prefix",
    pid: "0.FDO/VocabularyPrefix",
    description:
        "Every unique prefix a vocabulary can be identified with when importing it into an FDO. e.g., schema:.",
    cardinality: "1..*",
    primitiveDataType: "string",
})

export const VocabularyFormatAttribute = Attribute.makeSyntax({
    name: "FDO_vocabulary_file_format",
    pid: "0.FDO/VocabularyFormat",
    description:
        "The file format of the downloadable vocabulary available using 0.FDO/Data.",
    cardinality: "0..1",
    primitiveDataType: "string",
    whitelist: ["RDF/XML", "TTL", "N-Triples", "N-Quads", "JSON-LD"],
})

export const SPARQLCheckAttribute = Attribute.makeSyntax({
    name: "FDO_vocabulary_SPARQL_check",
    pid: "0.FDO/SPARQL_Check",
    description:
        "A parameterized SPARQL query (using $TERM% as placeholder) checking whether a term is valid in a vocabulary (output is boolean).",
    cardinality: "0..1",
    primitiveDataType: "string",
})

export const ContactAttribute = Attribute.makeAttrRef({
    name: "FDO_contact",
    pid: "0.FDO/Contact",
    description:
        "Some way to contact an entity responsible for this FDO or the resource behind it.",
    cardinality: "0..*",
})

export const LandingPageAttribute = Attribute.makeAttrRef({
    name: "FDO_landing_page",
    pid: "0.FDO/LandingPage",
    description:
        "An entry point to the resource primarily designed for human comprehension.",
    cardinality: "0..*",
})

export const CoreAttributes = {
    TypeAttribute,
    ProfileAttribute,
    MetadataAttribute,
    DataAsSelfAttribute,
    DataAsAttrRef,
    DataAttribute,
    NameAttribute,
    DescriptionAttribute,
    CardinalityAttribute,
    PrimitiveDataTypeAttribute,
    RegexAttribute,
    NumericIntervalAttribute,
    WhitelistAttribute,
    BlacklistAttribute,
    AllowedAttributeInAttrRefAttribute,
    AllowedPlainNameInAttrRefAttribute,
    AllowedProfileInProfileRefAttribute,
    ImportVocabularyAttribute,
    BasicAttribute,
    RefinedAttribute,
    AllowedAttributeInCombinationAttribute,
    AllowedAttributeInUnionAttribute,
    AttributeAttribute,
    DenyAdditionalAttributesAttribute,
    ExtendsAttribute,
    ValidationStrategyForCombinationAttribute,
    VocabularyPrefixAttribute,
    VocabularyFormatAttribute,
    SPARQLCheckAttribute,
    ContactAttribute,
    LandingPageAttribute,
}
