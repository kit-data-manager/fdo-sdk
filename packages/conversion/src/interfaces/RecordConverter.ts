import type {
    DefaultAttributeDef,
    FDORecord,
    ProfileDef,
} from "@fdo-sdk/primitives"

/**
 * A conversion from a value of type `TInput` to a value of type `TOutput`.
 *
 * This package is currently a scaffold: it defines the public contract only,
 * and no implementation ships with it.
 */
export interface RecordConverter {
    recordToProfile(record: FDORecord): ProfileDef<DefaultAttributeDef[]>

    recordToAttribute(record: FDORecord): DefaultAttributeDef

    attributeToRecord(attribute: DefaultAttributeDef): FDORecord

    profileToRecord(profile: ProfileDef<DefaultAttributeDef[]>): FDORecord
}
