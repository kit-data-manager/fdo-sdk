import type { PID } from "@fdo-sdk/primitives"

/**
 * The subset of a `fetch` response that the handle resolver uses. Declared
 * here instead of relying on the DOM or Node.js types so that the package can
 * be used in any runtime that provides a fetch-compatible implementation.
 */
export interface HandleNetFetchResponse {
    readonly ok: boolean
    readonly status: number
    json(): Promise<unknown>
}

export interface HandleNetFetchInit {
    readonly headers?: Readonly<Record<string, string>>
}

/**
 * A fetch-compatible function used to talk to the handle API. Can be replaced
 * for tests, for runtimes without a global `fetch`, or to add authentication
 * or caching.
 */
export type HandleNetFetch = (
    url: string,
    init?: HandleNetFetchInit,
) => Promise<HandleNetFetchResponse>

/**
 * Options of {@link HandleNetResolver}.
 */
export interface HandleNetResolverOptions {
    /**
     * Base URL of the handle API, without a trailing slash. Defaults to
     * `https://hdl.handle.net/api/handles`.
     */
    baseUrl?: string

    /**
     * Fetch implementation used to talk to the handle API. Defaults to the
     * global `fetch`.
     */
    fetch?: HandleNetFetch

    /**
     * Attribute PIDs that are rewritten when a handle is converted to an FDO
     * record. Defaults to translating the FDO attributes of the legacy
     * `21.11101` handle namespace to their `0.FDO` equivalents.
     *
     * Supplying a map replaces the defaults; pass an empty object to keep all
     * attribute PIDs exactly as they appear in the handle.
     */
    attributeAliases?: Readonly<Record<PID, PID>>
}
