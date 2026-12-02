import type { DefaultAttributeDef, PID, ProfileDef } from "@fdo-sdk/primitives"

/**
 * Profiles to register: either an array of profiles or a record whose values
 * are profiles, such as an imported namespace (`import * as PROFILES`).
 */
export type ProfileCollection =
    | readonly ProfileDef<readonly DefaultAttributeDef[]>[]
    | Record<string, ProfileDef<readonly DefaultAttributeDef[]>>

/**
 * Attributes to register: either an array of attribute definitions or a record
 * whose values are attribute definitions, such as an imported namespace.
 */
export type AttributeCollection =
    readonly DefaultAttributeDef[] | Record<string, DefaultAttributeDef>

/**
 * How severe a validation problem is.
 */
export type ValidationSeverity = "error" | "warning" | "info" | "hint"

/**
 * Identifier for the kind of constraint that was violated.
 */
export type ValidationCode =
    | "missing-required-attribute"
    | "unexpected-attribute"
    | "missing-profile"
    | "unknown-profile"
    | "unknown-attribute"
    | "invalid-cardinality"
    | "invalid-type"
    | "whitelist-violation"
    | "blacklist-violation"
    | "regex-violation"
    | "numeric-interval-violation"
    | "profile-ref-violation"
    | "attr-ref-violation"
    | "combination-violation"
    | "union-violation"
    | "vocabulary-violation"

/**
 * A single problem found while validating a record against a profile.
 */
export interface ValidationDiagnostic {
    severity: ValidationSeverity
    code: ValidationCode
    message: string
    attribute?: PID
}

/**
 * Parsed version of an attribute's numeric interval constraint, e.g. `[1, 3]`.
 */
export interface NumericInterval {
    /** Lower bound of the interval. */
    min: number
    /** Upper bound of the interval. */
    max: number
    /** Whether the lower bound itself is allowed. */
    minInclusive: boolean
    /** Whether the upper bound itself is allowed. */
    maxInclusive: boolean
}
