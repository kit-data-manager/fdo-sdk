import { Attribute } from "@fdo-sdk/primitives"

const OWNER = Attribute.makeSyntax({
    name: "owner",
    pid: "0.SIMPLE/OWNER",
    description: "The person or organisation responsible for the FDO.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const HELMHOLTZ_RESEARCH_FIELD = Attribute.makeSyntax({
    name: "helmholtzResearchField",
    pid: "0.SIMPLE/HELMHOLTZ_RESEARCH_FIELD",
    description: "The Helmholtz research field the resource belongs to.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const PROFILE = Attribute.makeProfileRef({
    name: "profile",
    pid: "0.SIMPLE/PROFILE",
    description:
        "The simple profile this record conforms to. Profile membership is usually recorded automatically through 0.FDO/Profile when a profile is applied.",
    cardinality: "0..1",
    allowedProfiles: [
        "0.SIMPLE/CORE",
        "0.SIMPLE/DATA_OBJECT",
        "0.SIMPLE/SOFTWARE",
        "0.SIMPLE/PUBLICATION",
    ],
})

const SOFTWARE_REPOSITORY_TYPE = Attribute.makeSyntax({
    name: "softwareRepositoryType",
    pid: "0.SIMPLE/SOFTWARE_REPOSITORY_TYPE",
    description: 'The type of the software repository, e.g. "git".',
    cardinality: "1..1",
    primitiveDataType: "string",
})

const SOFTWARE_LOCATION = Attribute.makeSyntax({
    name: "softwareLocation",
    pid: "0.SIMPLE/SOFTWARE_LOCATION",
    description: "The location where the software is stored.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const SOFTWARE_LICENSE = Attribute.makeSyntax({
    name: "softwareLicense",
    pid: "0.SIMPLE/SOFTWARE_LICENSE",
    description: "The license the software is published under.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const README_LOCATION = Attribute.makeSyntax({
    name: "readmeLocation",
    pid: "0.SIMPLE/README_LOCATION",
    description: "The location of the README file.",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const DATA_OBJECT_LOCATION = Attribute.makeSyntax({
    name: "dataObjectLocation",
    pid: "0.SIMPLE/DATA_OBJECT_LOCATION",
    description: "The location where the data object is stored.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const DATA_OBJECT_LICENSE = Attribute.makeSyntax({
    name: "dataObjectLicense",
    pid: "0.SIMPLE/DATA_OBJECT_LICENSE",
    description: "The license the data object is published under.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const MIME_TYPE = Attribute.makeSyntax({
    name: "mimeType",
    pid: "0.SIMPLE/MIME_TYPE",
    description: "The MIME type of the data object.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const DOI = Attribute.makeSyntax({
    name: "doi",
    pid: "0.SIMPLE/DOI",
    description: "The Digital Object Identifier of the publication.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const PUBLICATION_TITLE = Attribute.makeSyntax({
    name: "publicationTitle",
    pid: "0.SIMPLE/PUBLICATION_TITLE",
    description: "The title of the publication.",
    cardinality: "1..1",
    primitiveDataType: "string",
})

const PUBLICATION_CREATOR = Attribute.makeProfileRef({
    name: "publicationCreator",
    pid: "0.SIMPLE/PUBLICATION_CREATOR",
    description: "The creator(s) of the publication.",
    cardinality: "1..*",
})

const VERSION = Attribute.makeSyntax({
    name: "version",
    pid: "0.SIMPLE/VERSION",
    description: "The version of the resource.",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const PUBLICATION_DATE = Attribute.makeSyntax({
    name: "publicationDate",
    pid: "0.SIMPLE/PUBLICATION_DATE",
    description: "The date the publication was published.",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const CREATION_DATE = Attribute.makeSyntax({
    name: "creationDate",
    pid: "0.SIMPLE/CREATION_DATE",
    description: "The date the resource was created.",
    cardinality: "0..1",
    primitiveDataType: "string",
})

const IS_PART_OF = Attribute.makeProfileRef({
    name: "isPartOf",
    pid: "0.SIMPLE/IS_PART_OF",
    description: "The FDO record this record is part of.",
    cardinality: "0..*",
})

const HAS_PART = Attribute.makeProfileRef({
    name: "hasPart",
    pid: "0.SIMPLE/HAS_PART",
    description: "An FDO record that is part of this record.",
    cardinality: "0..*",
})

const CREATED_WITH_SOFTWARE = Attribute.makeProfileRef({
    name: "createdWithSoftware",
    pid: "0.SIMPLE/CREATED_WITH_SOFTWARE",
    description: "The software that was used to create this record.",
    cardinality: "0..*",
})

const LOCAL_ID = Attribute.makeSyntax({
    name: "localId",
    pid: "0.SIMPLE/LOCAL_ID",
    description: "The local identifier of the FDO record.",
    cardinality: "0..1",
    primitiveDataType: "string",
})

export const SIMPLE_ATTRIBUTES = {
    OWNER,
    HELMHOLTZ_RESEARCH_FIELD,
    PROFILE,
    SOFTWARE_REPOSITORY_TYPE,
    SOFTWARE_LOCATION,
    SOFTWARE_LICENSE,
    README_LOCATION,
    DATA_OBJECT_LOCATION,
    DATA_OBJECT_LICENSE,
    MIME_TYPE,
    DOI,
    PUBLICATION_TITLE,
    PUBLICATION_CREATOR,
    VERSION,
    PUBLICATION_DATE,
    CREATION_DATE,
    IS_PART_OF,
    HAS_PART,
    CREATED_WITH_SOFTWARE,
    LOCAL_ID,
}
