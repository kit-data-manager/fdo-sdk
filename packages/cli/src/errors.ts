export class CliError extends Error {
    constructor(message: string) {
        super(message)
        this.name = "CliError"
    }
}

export interface CommandIO {
    writeOut(text: string): void
    writeErr(text: string): void
}

export function defaultIO(): CommandIO {
    return {
        writeOut: (text) => {
            process.stdout.write(text)
        },
        writeErr: (text) => {
            process.stderr.write(text)
        },
    }
}

export function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error)
}

export function isNotFoundError(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ENOENT"
    )
}

export function reportError(
    io: CommandIO,
    message: string,
    input?: string,
): void {
    if (input === undefined) {
        io.writeErr(`error: ${message}\n`)
    } else {
        io.writeErr(`error: ${input}: ${message}\n`)
    }
}
