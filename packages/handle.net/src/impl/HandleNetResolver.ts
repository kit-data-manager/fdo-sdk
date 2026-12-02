import {
    DefaultFDORecord,
    isComplete,
    type CompleteFDORecord,
    type PID,
    type ResolveAdapter,
} from "@fdo-sdk/primitives"
import type {
    HandleNetFetch,
    HandleNetFetchResponse,
    HandleNetResolverOptions,
} from "../types.js"

const DEFAULT_BASE_URL = "https://hdl.handle.net/api/handles"

/**
 * FDO attributes of the legacy `21.11101` handle namespace, translated to the
 * `0.FDO` namespace used by this SDK. Handles published against the current
 * specification already use `0.FDO` PIDs and are left untouched.
 */
const DEFAULT_ATTRIBUTE_ALIASES: Readonly<Record<PID, PID>> = {
    "21.11101/Type": "0.FDO/Type",
    "21.11101/Profile": "0.FDO/Profile",
    "21.11101/Data": "0.FDO/Data",
    "21.11101/DataAsSelf": "0.FDO/DataAsSelf",
    "21.11101/DataAsAttrRef": "0.FDO/DataAsAttrRef",
    "21.11101/Metadata": "0.FDO/Metadata",
}

/**
 * A value of the handle API. Only the fields relevant for FDO records are
 * modelled; the handle system adds more metadata to each value.
 */
interface HandleApiValue {
    readonly type: string
    readonly data: {
        readonly value: unknown
    }
}

interface HandleApiResponse {
    readonly responseCode: number
    readonly handle?: string
    readonly message?: string
    readonly values?: readonly HandleApiValue[]
}

type AttributeValue = string | number | boolean

/**
 * Resolves FDO Records from the handle API.
 *
 * Publishing is not part of the handle system adapter: this package only
 * implements {@link ResolveAdapter#resolveRecord | resolveRecord}. Every
 * handle value whose type is an attribute PID becomes an attribute of the
 * record, and the handle itself becomes the record's {@link PID}. Handle
 * system values such as `HS_ADMIN` and `HS_PUBKEY` are not part of the FDO
 * record and are skipped.
 *
 * Handles from the legacy `21.11101` FDO namespace are normalized to the
 * `0.FDO` attributes used by this SDK (see
 * {@link HandleNetResolverOptions.attributeAliases}), so a record resolved
 * from `21.11155/SDK` reports its type, profile and data through
 * `0.FDO/Type`, `0.FDO/Profile` and `0.FDO/Data`.
 *
 * ```ts
 * const resolver = new HandleNetResolver()
 * const record = await resolver.resolveRecord("21.11155/SDK")
 * ```
 */
export class HandleNetResolver implements ResolveAdapter {
    private readonly baseUrl: string
    private readonly fetchImpl: HandleNetFetch
    private readonly attributeAliases: ReadonlyMap<PID, PID>

    constructor(options: HandleNetResolverOptions = {}) {
        this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "")
        this.fetchImpl = options.fetch ?? defaultFetch
        this.attributeAliases = new Map(
            Object.entries(
                options.attributeAliases ?? DEFAULT_ATTRIBUTE_ALIASES,
            ),
        )
    }

    /**
     * Resolves a handle to an FDO record.
     *
     * Returns `undefined` when the handle does not exist. Throws when the
     * handle API cannot be reached, answers with an unexpected response code,
     * or when the handle exists but does not describe a complete FDO record.
     */
    async resolveRecord(
        recordPID: PID,
    ): Promise<CompleteFDORecord | undefined> {
        const response = await this.fetchRecord(recordPID)
        if (response === undefined) return undefined

        const record = this.toFDORecord(response, recordPID)
        if (!isComplete(record)) {
            throw new Error(
                `Handle ${recordPID} does not describe a complete FDO record: expected 0.FDO/Type, 0.FDO/Profile and 0.FDO/Data attributes`,
            )
        }
        return record
    }

    private async fetchRecord(
        pid: PID,
    ): Promise<HandleApiResponse | undefined> {
        const url = `${this.baseUrl}/${encodeURIComponent(pid)}`

        let response: HandleNetFetchResponse
        try {
            response = await this.fetchImpl(url, {
                headers: { accept: "application/json" },
            })
        } catch (cause) {
            throw new Error(`Failed to resolve handle ${pid}`, { cause })
        }

        // The handle API answers with 404 for handles it does not know.
        if (response.status === 404) return undefined
        if (!response.ok) {
            throw new Error(
                `Handle API request for ${pid} failed with status ${response.status}`,
            )
        }

        let body: unknown
        try {
            body = await response.json()
        } catch (cause) {
            throw new Error(
                `Handle API returned invalid JSON for handle ${pid}`,
                { cause },
            )
        }

        if (!isHandleApiResponse(body)) {
            throw new Error(
                `Handle API returned an unexpected response for handle ${pid}`,
            )
        }

        // 1 is success, 100 means that the handle does not exist.
        if (body.responseCode === 100) return undefined
        if (body.responseCode !== 1) {
            const message =
                body.message === undefined ? "" : ` (${body.message})`
            throw new Error(
                `Handle API could not resolve handle ${pid}: response code ${body.responseCode}${message}`,
            )
        }

        return body
    }

    private toFDORecord(
        response: HandleApiResponse,
        requestedPID: PID,
    ): DefaultFDORecord {
        const record = new DefaultFDORecord(response.handle ?? requestedPID)
        const valuesByAttribute = new Map<PID, AttributeValue[]>()

        for (const value of response.values ?? []) {
            // Handle system values (HS_ADMIN, HS_PUBKEY, ...) have type names
            // without a namespace and are not FDO attributes.
            if (!value.type.includes("/")) continue
            if (!isAttributeValue(value.data.value)) continue

            const attribute =
                this.attributeAliases.get(value.type) ?? value.type
            const values = valuesByAttribute.get(attribute) ?? []
            values.push(value.data.value)
            valuesByAttribute.set(attribute, values)
        }

        for (const [attribute, values] of valuesByAttribute) {
            record.addAttribute(
                attribute,
                values.length === 1 ? values[0]! : values,
            )
        }

        return record
    }
}

const defaultFetch: HandleNetFetch = (url, init) => {
    const fetchImpl = globalThis.fetch
    if (typeof fetchImpl !== "function") {
        throw new Error(
            "No global fetch implementation is available. Pass a fetch implementation to HandleNetResolver.",
        )
    }
    return fetchImpl(url, init)
}

function isAttributeValue(value: unknown): value is AttributeValue {
    return (
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
    )
}

function isHandleApiResponse(value: unknown): value is HandleApiResponse {
    if (typeof value !== "object" || value === null) return false

    if (!("responseCode" in value) || typeof value.responseCode !== "number") {
        return false
    }
    if ("message" in value && typeof value.message !== "string") {
        return false
    }
    if ("values" in value) {
        if (!Array.isArray(value.values)) return false
        for (const entry of value.values) {
            if (!isHandleApiValue(entry)) return false
        }
    }
    return true
}

function isHandleApiValue(value: unknown): value is HandleApiValue {
    if (typeof value !== "object" || value === null) return false

    if (!("type" in value) || typeof value.type !== "string") return false
    if (!("data" in value)) return false
    if (typeof value.data !== "object" || value.data === null) return false
    return "value" in value.data
}
