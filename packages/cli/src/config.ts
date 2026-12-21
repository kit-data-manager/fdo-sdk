import { readFile } from "node:fs/promises"
import path from "node:path"
import type { PID } from "@fdo-sdk/core"
import { parseDocument } from "yaml"
import { isAdapterKind, type AdapterKind } from "./adapters.js"
import { CliError, errorMessage, isNotFoundError } from "./errors.js"

export const CONFIG_FILENAMES = ["fdo-sdk.yaml", "fdo-sdk.yml"] as const

export interface ConfigTypes {
    readonly file: string
    readonly resolvers: Partial<Record<AdapterKind, readonly PID[]>>
}

export interface FdoSdkConfig {
    readonly types: ConfigTypes
}

export interface LoadedConfig {
    readonly path: string
    readonly config: FdoSdkConfig
}

export function parseConfig(source: string, filePath: string): FdoSdkConfig {
    let document
    try {
        document = parseDocument(source)
    } catch (error) {
        throw new CliError(
            `could not parse ${filePath}: ${errorMessage(error)}`,
        )
    }

    const firstError = document.errors[0]
    if (firstError !== undefined) {
        throw new CliError(`invalid YAML in ${filePath}: ${firstError.message}`)
    }

    const value: unknown = document.toJS()
    if (!isRecord(value)) {
        throw new CliError(`${filePath}: expected a top-level mapping`)
    }

    const typesValue = value.types
    if (!isRecord(typesValue)) {
        throw new CliError(`${filePath}: missing or invalid "types" mapping`)
    }

    const fileValue = typesValue.file
    if (typeof fileValue !== "string" || fileValue.trim().length === 0) {
        throw new CliError(
            `${filePath}: "types.file" must be a non-empty string`,
        )
    }

    const resolversValue = typesValue.resolvers
    if (!isRecord(resolversValue)) {
        throw new CliError(
            `${filePath}: missing or invalid "types.resolvers" mapping`,
        )
    }

    const resolvers: Partial<Record<AdapterKind, readonly PID[]>> = {}
    for (const [name, rawPIDs] of Object.entries(resolversValue)) {
        if (!isAdapterKind(name)) {
            throw new CliError(`${filePath}: unsupported resolver "${name}"`)
        }
        if (!Array.isArray(rawPIDs)) {
            throw new CliError(
                `${filePath}: "types.resolvers.${name}" must be a list of PIDs`,
            )
        }
        const pids = rawPIDs.map((rawPID, index) => {
            if (typeof rawPID !== "string" || rawPID.trim().length === 0) {
                throw new CliError(
                    `${filePath}: "types.resolvers.${name}[${index}]" must be a non-empty string PID`,
                )
            }
            return rawPID.trim()
        })
        resolvers[name] = pids
    }

    return {
        types: {
            file: fileValue.trim(),
            resolvers,
        },
    }
}

export async function loadConfig(cwd: string): Promise<LoadedConfig> {
    for (const filename of CONFIG_FILENAMES) {
        const configPath = path.resolve(cwd, filename)
        let source: string
        try {
            source = await readFile(configPath, "utf8")
        } catch (error) {
            if (isNotFoundError(error)) continue
            throw new CliError(
                `could not read ${configPath}: ${errorMessage(error)}`,
            )
        }
        return {
            path: configPath,
            config: parseConfig(source, configPath),
        }
    }
    throw new CliError(
        `config file not found in ${cwd} (expected ${CONFIG_FILENAMES.join(" or ")})`,
    )
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value)
}
