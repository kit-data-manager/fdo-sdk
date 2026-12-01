import { Profile } from "@fdo-sdk/primitives"
import { SIMPLE_ATTRIBUTES } from "./attributes.js"

export const SIMPLE_PROFILES = {
    CORE: Profile.make({
        pid: "0.SIMPLE/CORE",
        name: "Simple Core Profile",
        description: "The minimal profile all simple FDO records conform to.",
        attributes: [
            SIMPLE_ATTRIBUTES.OWNER,
            SIMPLE_ATTRIBUTES.HELMHOLTZ_RESEARCH_FIELD,
        ],
    }),
    DATA_OBJECT: Profile.make({
        pid: "0.SIMPLE/DATA_OBJECT",
        name: "Simple Data Object Profile",
        description: "Describes a data object.",
        attributes: [
            SIMPLE_ATTRIBUTES.DATA_OBJECT_LOCATION,
            SIMPLE_ATTRIBUTES.DATA_OBJECT_LICENSE,
            SIMPLE_ATTRIBUTES.MIME_TYPE,
            SIMPLE_ATTRIBUTES.IS_PART_OF,
            SIMPLE_ATTRIBUTES.CREATED_WITH_SOFTWARE,
        ],
    }),
    SOFTWARE: Profile.make({
        pid: "0.SIMPLE/SOFTWARE",
        name: "Simple Software Profile",
        description: "Describes a software package.",
        attributes: [
            SIMPLE_ATTRIBUTES.SOFTWARE_REPOSITORY_TYPE,
            SIMPLE_ATTRIBUTES.SOFTWARE_LOCATION,
            SIMPLE_ATTRIBUTES.SOFTWARE_LICENSE,
            SIMPLE_ATTRIBUTES.README_LOCATION,
        ],
    }),
    PUBLICATION: Profile.make({
        pid: "0.SIMPLE/PUBLICATION",
        name: "Simple Publication Profile",
        description: "Describes a publication.",
        attributes: [
            SIMPLE_ATTRIBUTES.DOI,
            SIMPLE_ATTRIBUTES.PUBLICATION_TITLE,
            SIMPLE_ATTRIBUTES.PUBLICATION_CREATOR,
            SIMPLE_ATTRIBUTES.HAS_PART,
        ],
    }),
}
