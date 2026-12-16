import {
    type AnyAttributeDef,
    type DefaultAttributeDef,
} from "./AttributeDef.js"
import type { PID } from "../types.js"

export type DefaultProfileDef = ProfileDef<readonly AnyAttributeDef[]>

/**
 * This interface defines an FDO Profile. It consists of the PID of the profile,
 * and the expected attributes.
 */
export interface ProfileDef<Attributes extends readonly DefaultAttributeDef[]> {
    pid: PID
    attributes: Attributes
    name: string | string[]

    /**
     * Keeps a reference to all profiles this profile directly extends.
     * Note that this value is not used for type inference.
     * Instead, all attributes inherited from extended profiles must be
     * explicitly placed in {@link attributes}.
     */
    extends?: PID | PID[] | undefined
    description?: string | string[] | undefined
    denyAdditionalAttributes?: boolean | undefined
}
