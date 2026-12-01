import {
    type AttributeAnyType,
    type AttributeDef,
    type CardinalityType,
} from "./AttributeDef.js"
import type { PID } from "../types.js"

/**
 * This interface defines an FDO Profile. It consists of the PID of the profile,
 * and the expected attributes.
 */
export interface ProfileDef<
    Attributes extends readonly AttributeDef<
        string,
        AttributeAnyType,
        CardinalityType
    >[],
> {
    pid: PID
    attributes: Attributes
    name?: string | string[]
    description?: string | string[]
    denyAdditionalAttributes?: boolean
}

export const Profile = {
    /**
     * @see ProfileDef
     * @param details
     */
    make<
        Attributes extends readonly AttributeDef<
            string,
            AttributeAnyType,
            CardinalityType
        >[],
        UsedProfile extends ProfileDef<Attributes>,
    >(details: UsedProfile): UsedProfile {
        return details
    },
}
