import type {
    AttributeDef,
    AttrsToObj,
    DefaultAttributeDef,
    DefaultProfileDef,
    ProfileDef,
} from "./interfaces/index.js"

/**
 * The local ID is a locally unique (e.g. within the context of a specific mapping) identifier for one FDO record.
 * Care must be taken to ensure the local identifier is always unique and always the same for each
 * thing that will be represented as an FDO record.
 */
export type LocalID = `LOCAL/${string}`

/**
 * The PID is the globally unique and persistent identifier of a published FDO record. Its structure
 * depends on the FDO flavor.
 */
export type PID = string

export const SKIP_MARKER_SYMBOL = Symbol("Skip marker")
export const KEEP_MARKER_SYMBOL = Symbol("Keep marker")
export const REFERENCE_MARKER_SYMBOL = Symbol("Reference marker")

export type KeepMarker = { mark: typeof KEEP_MARKER_SYMBOL }
export type SkipMarker = { mark: typeof SKIP_MARKER_SYMBOL }
export type ReferenceMarker = {
    mark: typeof REFERENCE_MARKER_SYMBOL
    ref:
        | Omit<ReferenceDeclaration & { direction: "uni" }, "fromAttribute">
        | Omit<ReferenceDeclaration & { direction: "bidi" }, "fromAttribute">
}

/**
 * @internal
 */
type AddMarker<T> =
    T extends Array<infer Inner>
        ? (Inner | KeepMarker | SkipMarker | ReferenceMarker)[]
        : T | KeepMarker | SkipMarker | ReferenceMarker

/**
 * @internal
 */
export type WithMarkers<P extends Record<string, unknown>> = {
    [key in keyof P]: AddMarker<P[key]>
}

export type UniReferenceDeclaration = {
    direction: "uni"
    /**
     * Attribute of the local record that references toRecord
     */
    fromAttribute: PID
    /**
     * local ID or PID of target record
     */
    toRecord: LocalID | PID
}

export type BidiReferenceDeclaration = {
    direction: "bidi"
    /**
     * Attribute of the local record that references toRecord
     */
    fromAttribute: PID
    /**
     * Attribute of toRecord where the back-reference to this record will be placed
     */
    inverseAttribute: PID
    /**
     * local ID or PID of target record
     */
    toRecord: LocalID | PID
}

/**
 * Declares a reference between two records. Either unidirectional or bidirectional.
 */
export type ReferenceDeclaration =
    UniReferenceDeclaration | BidiReferenceDeclaration

export type Simplify<T> = { [K in keyof T]: T[K] } & {}

type FilterMandatoryAttributes<A extends DefaultAttributeDef> =
    A extends DefaultAttributeDef
        ? A["cardinality"] extends `0..${number | "*"}`
            ? never
            : A
        : never

export type ExtractMandatoryAttrNames<P extends DefaultProfileDef> =
    P extends ProfileDef<readonly (infer Attr extends DefaultAttributeDef)[]>
        ? FilterMandatoryAttributes<Attr>["name"]
        : never

export type Has<K extends string> = {
    readonly "~attributes": { readonly [P in K]: true }
}

export type ToString<E> = E extends string ? E : never

/**
 * @internal
 * Turns the attributes of a profile into an object in the form
 * <key: attribute name>: <value: attribute value type with cardinality>.
 * Root attributes (`FDO_type`, `FDO_data`, `FDO_profile`) are always
 * included as optional keys: they are managed by their own dedicated
 * methods, but may be provided here.
 */
export type ProfileAttrObject<P extends DefaultProfileDef> =
    P extends ProfileDef<infer Attrs extends readonly DefaultAttributeDef[]>
        ? Simplify<AttrsToObj<Attrs>>
        : never

/**
 * @internal
 * The keys of `Attributes` that are not defined by the profile.
 */
export type ExtraProfileAttrKeys<
    Attributes extends object,
    ProfileAttributes extends object,
> = keyof Attributes extends string
    ? Exclude<keyof Attributes, keyof ProfileAttributes>
    : never

/**
 * @internal
 * `Attributes` with every key that the profile does not define typed as
 * `never`, so passing an unknown attribute name to a profile is a type error.
 */
export type RestrictToProfileAttributes<
    Attributes extends object,
    ProfileAttributes extends object,
> = Attributes & {
    [K in ExtraProfileAttrKeys<Attributes, ProfileAttributes>]: never
}
