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

export type KeepMarker = { mark: "keep" }
export type SkipMarker = { mark: "skip" }
export type ReferenceMarker = {
    mark: "reference"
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
export type WithMarkers<P extends object> = {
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
