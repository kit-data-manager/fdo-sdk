import type { ProfileDef, AnyAttributeDef } from "../interfaces/index.js"

export const Profile = {
    /**
     * @see ProfileDef
     * @param details
     */
    make<Attributes extends readonly AnyAttributeDef[]>(
        details: ProfileDef<Attributes>,
    ): ProfileDef<Attributes> {
        return details
    },

    /**
     * @see ProfileDef
     * @param details
     * @param parentProfiles
     */
    makeExtends<
        Attributes extends AnyAttributeDef,
        ParentAttributes extends AnyAttributeDef,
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
