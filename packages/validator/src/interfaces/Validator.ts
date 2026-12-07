import type {
    DefaultAttributeDef,
    ProfileDef,
    ReadOnlyFDORecord,
} from "@fdo-sdk/primitives"
import type {
    AttributeCollection,
    ProfileCollection,
    ValidationDiagnostic,
} from "../types.js"
import type { ResolveAdapter } from "@fdo-sdk/primitives"

/**
 * Validates FDO records against profiles and attribute definitions that were
 * registered upfront.
 *
 * A record declares the profiles it conforms to in its `0.FDO/Profile`
 * attribute, readable via {@link ReadOnlyFDORecord.getProfile}. The validator
 * resolves those PIDs against the registered profiles, so callers no longer
 * have to pass the profiles for every validation.
 */
export interface Validator {
    /**
     * Automatically resolve all encountered profiles and attributes using
     * the given resolver.
     *
     * @param resolver The resolver to use for resolving profile and attribute
     * records
     * @returns This validator, to allow chaining.
     */
    autoResolve(resolver: ResolveAdapter): this

    /**
     * Register a profile under its PID. The attributes declared by the profile
     * are registered as well.
     *
     * @param profile The profile to register.
     * @returns This validator, to allow chaining.
     */
    registerProfile(profile: ProfileDef<readonly DefaultAttributeDef[]>): this

    /**
     * Register a single attribute definition under its PID. Useful for
     * attributes that are present on records but not declared by any
     * registered profile.
     *
     * @param attribute The attribute definition to register.
     * @returns This validator, to allow chaining.
     */
    registerAttribute(attribute: DefaultAttributeDef): this

    /**
     * Register several profiles at once. Accepts an array of profiles or a
     * record whose values are profiles, such as an imported namespace.
     *
     * @param profiles The profiles to register.
     * @returns This validator, to allow chaining.
     */
    registerProfiles(profiles: ProfileCollection): this

    /**
     * Register several attribute definitions at once. Accepts an array of
     * attribute definitions or a record whose values are attribute
     * definitions, such as an imported namespace.
     *
     * @param attributes The attribute definitions to register.
     * @returns This validator, to allow chaining.
     */
    registerAttributes(attributes: AttributeCollection): this

    /**
     * Validate a record. The record is checked against every profile it
     * declares in `0.FDO/Profile`, and every attribute present on the record
     * is checked against its registered definition (including attributes that
     * no profile declares).
     *
     * Records without a profile declaration produce a `missing-profile`
     * warning. Declared profiles and present attributes without a registered
     * definition are reported as `unknown-profile` and `unknown-attribute`
     * warnings, because they cannot be validated.
     *
     * @param record The record to validate.
     * @returns A list of {@link ValidationDiagnostic}s; empty when the record
     * is valid.
     */
    validateRecord(record: ReadOnlyFDORecord): ValidationDiagnostic[]

    /**
     * Validate every attribute present on the record against its registered
     * definition, without checking profile requirements. Use this to check
     * values and constraints of attributes that no profile requires, or to
     * validate a record that does not (yet) declare any profiles.
     *
     * The `0.FDO/Profile` attribute itself is skipped, since it declares the
     * profiles rather than carrying data to validate. Attributes without a
     * registered definition produce an `unknown-attribute` warning.
     *
     * @param record The record whose attributes should be validated.
     * @returns A list of {@link ValidationDiagnostic}s found on the present
     * attributes; empty when all of them are valid.
     */
    validateAttributes(record: ReadOnlyFDORecord): ValidationDiagnostic[]
}
