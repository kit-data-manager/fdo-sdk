import type { PID, ResolveAdapter } from "@fdo-sdk/core"
import { HandleNetResolver } from "@fdo-sdk/handle.net"

export const ADAPTER_KINDS = ["handle.net"] as const

export type AdapterKind = (typeof ADAPTER_KINDS)[number]

export function isAdapterKind(value: string): value is AdapterKind {
    return ADAPTER_KINDS.some((kind) => kind === value)
}

export interface ResolvedInput {
    readonly input: string
    readonly pid: PID
    readonly adapter: AdapterKind
}

export interface InputError {
    readonly error: string
}

export type InputClassification = ResolvedInput | InputError

export type AdapterFactory = () => ResolveAdapter

export type AdapterFactories = Readonly<Record<AdapterKind, AdapterFactory>>

const HANDLE_HOSTS: ReadonlySet<string> = new Set([
    "hdl.handle.net",
    "handle.net",
])

const HANDLE_PID_PATTERN = /^[^\s/]+\.[^\s/]+\/\S+$/

export function classifyInput(raw: string): InputClassification {
    const trimmed = raw.trim()
    if (trimmed.length === 0) {
        return { error: "empty input" }
    }

    if (trimmed.includes("://")) {
        let url: URL
        try {
            url = new URL(trimmed)
        } catch {
            return {
                error: `unsupported input: ${raw} (expected a handle PID or handle URL)`,
            }
        }

        if (url.protocol === "http:" || url.protocol === "https:") {
            if (!HANDLE_HOSTS.has(url.hostname.toLowerCase())) {
                return { error: "unsupported URL (no adapter available)" }
            }

            let pid: string
            try {
                pid = decodeURIComponent(url.pathname.replace(/^\/+/, ""))
            } catch {
                return { error: `invalid percent-encoding in URL: ${raw}` }
            }

            if (pid.length === 0) {
                return { error: "handle URL has an empty path" }
            }

            return { input: raw, pid, adapter: "handle.net" }
        }
    }

    if (HANDLE_PID_PATTERN.test(trimmed)) {
        return { input: raw, pid: trimmed, adapter: "handle.net" }
    }

    return {
        error: `unsupported input: ${raw} (expected a handle PID or handle URL)`,
    }
}

export function createDefaultAdapterFactories(): AdapterFactories {
    return {
        "handle.net": () => new HandleNetResolver(),
    }
}

export function createAdapterPool(
    factories: AdapterFactories,
): (kind: AdapterKind) => ResolveAdapter {
    const adapters = new Map<AdapterKind, ResolveAdapter>()
    return (kind: AdapterKind) => {
        const existing = adapters.get(kind)
        if (existing !== undefined) return existing
        const created = factories[kind]()
        adapters.set(kind, created)
        return created
    }
}
