import type {
    AttributeAnyType,
    AttributeDef,
    CardinalityType,
    ProfileDef,
} from "../interfaces/index.js"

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
    >(details: ProfileDef<Attributes>): ProfileDef<Attributes> {
        return details
    },

    /**
     * @see ProfileDef
     * @param details
     * @param parentProfiles
     */
    makeExtends<
        Attributes extends AttributeDef<
            string,
            AttributeAnyType,
            CardinalityType
        >,
        ParentAttributes extends AttributeDef<
            string,
            AttributeAnyType,
            CardinalityType
        >,
    >(
        details: ProfileDef<Attributes[]>,
        parentProfiles: ProfileDef<ParentAttributes[]>[],
    ): ProfileDef<(Attributes | ParentAttributes)[]> {
        return {
            ...details,
            attributes: [
                ...details.attributes,
                ...parentProfiles.map((p) => p.attributes).flat(),
            ],
        }
    },
}
