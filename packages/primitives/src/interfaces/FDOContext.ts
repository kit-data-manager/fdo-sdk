import type { DefaultAttributeDef } from "./AttributeDef.js"
import type { PID } from "../types.js"
import type { ProfileDef } from "./ProfileDef.js"

export interface FDOContext {
    readonly attributes: Map<PID, DefaultAttributeDef>
    readonly profiles: Map<PID, ProfileDef<DefaultAttributeDef[]>>

    registerAttribute(attribute: DefaultAttributeDef): void
    registerProfile(profile: ProfileDef<DefaultAttributeDef[]>): void
    lookupAttribute(pid: PID): DefaultAttributeDef | undefined
    lookupProfile(pid: PID): ProfileDef<DefaultAttributeDef[]> | undefined
}
