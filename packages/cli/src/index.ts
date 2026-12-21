#!/usr/bin/env node
import { realpathSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { Command, InvalidArgumentError } from "commander"
import type { AdapterFactories } from "./adapters.js"
import { runGenerate } from "./commands/generate.js"
import { runInspect } from "./commands/inspect.js"
import { runResolve } from "./commands/resolve.js"
import {
    defaultIO,
    errorMessage,
    reportError,
    type CommandIO,
} from "./errors.js"

const VERSION = "0.1.0"

export interface CreateProgramOptions {
    readonly io?: CommandIO | undefined
    readonly adapters?: AdapterFactories | undefined
    readonly cwd?: string | undefined
    readonly onExitCode?: ((code: number) => void) | undefined
}

export interface RunCliOptions {
    readonly io?: CommandIO | undefined
    readonly adapters?: AdapterFactories | undefined
    readonly cwd?: string | undefined
}

function parsePort(value: string): number {
    if (!/^\d+$/.test(value)) {
        throw new InvalidArgumentError(
            "port must be an integer between 0 and 65535",
        )
    }
    const port = Number(value)
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
        throw new InvalidArgumentError(
            "port must be an integer between 0 and 65535",
        )
    }
    return port
}

export function createProgram(options: CreateProgramOptions = {}): Command {
    const io = options.io ?? defaultIO()
    const setExitCode =
        options.onExitCode ??
        ((code: number) => {
            if (code !== 0) process.exitCode = code
        })

    const program = new Command()
    program
        .name("fdo-sdk")
        .description("FDO SDK command line tool")
        .version(VERSION)

    program
        .command("generate")
        .description(
            "Generate attribute and profile definitions from the configured FDO records",
        )
        .action(async () => {
            const code = await runGenerate({
                io,
                adapters: options.adapters,
                cwd: options.cwd,
            })
            if (code !== 0) setExitCode(code)
        })

    program
        .command("inspect")
        .description("Start the FDO SDK inspector (work in progress)")
        .option("--port <number>", "port to listen on", parsePort, 8080)
        .option("--host <host>", "host to bind to", "127.0.0.1")
        .action(async (commandOptions: { port: number; host: string }) => {
            const code = await runInspect(
                {
                    host: commandOptions.host,
                    port: commandOptions.port,
                },
                { io },
            )
            if (code !== 0) setExitCode(code)
        })

    program
        .command("resolve")
        .description("Resolve an FDO record and print it as JSON")
        .argument("<input>", "handle PID or handle URL of the record")
        .action(async (input: string) => {
            const code = await runResolve(input, {
                io,
                adapters: options.adapters,
            })
            if (code !== 0) setExitCode(code)
        })

    return program
}

export async function runCli(
    argv: readonly string[] = process.argv,
    options: RunCliOptions = {},
): Promise<number> {
    const io = options.io ?? defaultIO()
    let exitCode = 0
    const program = createProgram({
        io,
        adapters: options.adapters,
        cwd: options.cwd,
        onExitCode: (code) => {
            exitCode = code
        },
    })

    try {
        await program.parseAsync([...argv])
    } catch (error) {
        reportError(io, errorMessage(error))
        return 1
    }
    return exitCode
}

function isDirectExecution(): boolean {
    const entry = process.argv[1]
    if (entry === undefined) return false
    const modulePath = fileURLToPath(import.meta.url)
    try {
        return realpathSync(entry) === realpathSync(modulePath)
    } catch {
        return entry === modulePath
    }
}

if (isDirectExecution()) {
    runCli()
        .then((code) => {
            if (code !== 0) process.exitCode = code
        })
        .catch((error: unknown) => {
            reportError(defaultIO(), errorMessage(error))
            process.exitCode = 1
        })
}
