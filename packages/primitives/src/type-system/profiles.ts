import { DataAttribute, ProfileAttribute, TypeAttribute } from "./attributes.js"
import { Profile } from "../interfaces/Profile.js"

export const RootProfile = Profile.make({
    pid: "0.FDO/Root",
    attributes: [TypeAttribute, ProfileAttribute, DataAttribute],
    name: "FDO_root_profile",
    description:
        "This FDO defines the root profile. Any FDO must be valid against the root profile. The root profile requires three attributes: 0.FDO/Type, 0.FDO/Profile, 0.FDO/Data.These three attributes must be used in any FDO. The root profile can and should be extended by other profiles.",
})
