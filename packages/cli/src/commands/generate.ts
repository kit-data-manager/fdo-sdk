import { writeFile } from "node:fs/promises"
import path from "node:path"
import { generate } from "@fdo-sdk/codegen"
import {
    DefaultGraphResolver,
    DefaultRecordConverter,
    PublishedFDOGraph,
} from "@fdo-sdk/core"
import {
    ADAPTER_KINDS,
    createAdapterPool,
    createDefaultAdapterFactories,
    type AdapterFactories,
} from "../adapters.js"
import { loadConfig } from "../config.js"
import {
    CliError,
    defaultIO,
    errorMessage,
    isNotFoundError,
    reportError,
    type CommandIO,
} from "../errors.js"

export interface GenerateDeps {
    readonly io?: CommandIO | undefined
    readonly adapters?: AdapterFactories | undefined
    readonly cwd?: string | undefined
}

interface InputFailure {
    readonly input: string
    readonly message: string
}

export async function runGenerate(deps: GenerateDeps = {}): Promise<number> {
    const io = deps.io ?? defaultIO()
    const cwd = deps.cwd ?? process.cwd()

    let loadedConfig
    try {
        loadedConfig = await loadConfig(cwd)
    } catch (error) {
        reportError(io, errorMessage(error))
        return 1
    }

    const getAdapter = createAdapterPool(
        deps.adapters ?? createDefaultAdapterFactories(),
    )
    const converter = new DefaultRecordConverter()
    const graph = new PublishedFDOGraph()
    const failures: InputFailure[] = []
    let succeeded = 0

    for (const kind of ADAPTER_KINDS) {
        const pids = loadedConfig.config.types.resolvers[kind]
        if (pids === undefined) continue

        for (const pid of pids) {
            try {
                const adapter = getAdapter(kind)
                const record = await adapter.resolveRecord(pid)
                if (record === undefined) {
                    failures.push({
                        input: pid,
                        message: `record ${pid} not found`,
                    })
                    continue
                }
                if (
                    !converter.isProfileDefRecord(record) &&
                    !converter.isAttributeDefRecord(record)
                ) {
                    failures.push({
                        input: pid,
                        message: "not an FDO attribute or profile definition",
                    })
                    continue
                }

                const closure = await new DefaultGraphResolver(
                    adapter,
                ).resolveTransitiveClosure(pid)
                for (const closureRecord of closure.asArray()) {
                    graph.addRecord(closureRecord)
                }
                succeeded++
            } catch (error) {
                failures.push({ input: pid, message: errorMessage(error) })
            }
        }
    }

    if (succeeded === 0) {
        for (const failure of failures) {
            reportError(io, failure.message, failure.input)
        }
        return 1
    }

    const outputPath = path.resolve(
        path.dirname(loadedConfig.path),
        loadedConfig.config.types.file,
    )

    let code: string
    let attributeCount = 0
    let profileCount = 0
    try {
        for (const record of graph.asArray()) {
            if (converter.isAttributeDefRecord(record)) attributeCount++
            else if (converter.isProfileDefRecord(record)) profileCount++
        }
        code = generate(graph)
    } catch (error) {
        reportError(io, errorMessage(error))
        for (const failure of failures) {
            reportError(io, failure.message, failure.input)
        }
        return 1
    }

    try {
        await writeOutput(outputPath, code)
    } catch (error) {
        reportError(io, errorMessage(error))
        for (const failure of failures) {
            reportError(io, failure.message, failure.input)
        }
        return 1
    }

    io.writeOut(
        `Generated ${attributeCount} attribute(s) and ${profileCount} profile(s) in ${outputPath}\n`,
    )

    for (const failure of failures) {
        reportError(io, failure.message, failure.input)
    }
    return failures.length === 0 ? 0 : 1
}

async function writeOutput(filePath: string, content: string): Promise<void> {
    try {
        await writeFile(filePath, content, "utf8")
    } catch (error) {
        if (isNotFoundError(error)) {
            const directory = path.dirname(filePath)
            throw new CliError(`output directory does not exist: ${directory}`)
        }
        throw new CliError(
            `could not write ${filePath}: ${errorMessage(error)}`,
        )
    }
}
