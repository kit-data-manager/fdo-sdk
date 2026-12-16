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
}
