import { Attribute } from "../interfaces/Attribute.js"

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
    cardinality: "0..1",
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
