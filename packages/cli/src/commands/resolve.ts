import {
    classifyInput,
    createAdapterPool,
    createDefaultAdapterFactories,
    type AdapterFactories,
} from "../adapters.js"
import {
    defaultIO,
    errorMessage,
    reportError,
    type CommandIO,
} from "../errors.js"

export interface ResolveDeps {
    readonly io?: CommandIO | undefined
    readonly adapters?: AdapterFactories | undefined
}

export async function runResolve(
    input: string,
    deps: ResolveDeps = {},
): Promise<number> {
    const io = deps.io ?? defaultIO()
    const classification = classifyInput(input)
    if ("error" in classification) {
        reportError(io, classification.error, input)
        return 1
    }

    try {
        const getAdapter = createAdapterPool(
            deps.adapters ?? createDefaultAdapterFactories(),
        )
        const adapter = getAdapter(classification.adapter)
        const record = await adapter.resolveRecord(classification.pid)
        if (record === undefined) {
            reportError(io, `record ${classification.pid} not found`)
            return 1
        }

        io.writeOut(`${JSON.stringify(record.toJSON(), null, 2)}\n`)
        return 0
    } catch (error) {
        reportError(io, errorMessage(error))
        return 1
    }
}
