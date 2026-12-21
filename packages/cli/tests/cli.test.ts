import { CommanderError } from "commander"
import { describe, expect, it } from "vitest"
import { createProgram } from "../src/index.js"

interface ParsedResult {
    stdout: string
    stderr: string
    exitCode: number
}

async function parse(args: string[]): Promise<ParsedResult> {
    const program = createProgram()
    const stdout: string[] = []
    const stderr: string[] = []
    const output = {
        writeOut: (text: string) => {
            stdout.push(text)
        },
        writeErr: (text: string) => {
            stderr.push(text)
        },
    }
    program.configureOutput(output)
    program.exitOverride()
    for (const command of program.commands) {
        command.configureOutput(output)
        command.exitOverride()
    }

    let exitCode = 0
    try {
        await program.parseAsync(["node", "fdo-sdk", ...args])
    } catch (error) {
        if (error instanceof CommanderError) {
            exitCode = error.exitCode
        } else {
            throw error
        }
    }
    return {
        stdout: stdout.join(""),
        stderr: stderr.join(""),
        exitCode,
    }
}

describe("CLI", () => {
    it("lists all commands in help output", async () => {
        const result = await parse(["help"])

        expect(result.stdout).toContain("generate")
        expect(result.stdout).toContain("inspect")
        expect(result.stdout).toContain("resolve")
        expect(result.stdout).toContain("help")
    })

    it("documents generate help output", async () => {
        const result = await parse(["help", "generate"])

        expect(result.stdout).toContain("fdo-sdk generate")
        expect(result.stdout).toContain("configured FDO records")
    })

    it("documents inspect options in help output", async () => {
        const result = await parse(["inspect", "--help"])

        expect(result.stdout).toContain("--port")
        expect(result.stdout).toContain("--host")
    })

    it("rejects resolve without an input", async () => {
        const result = await parse(["resolve"])

        expect(result.exitCode).not.toBe(0)
        expect(result.stderr).toMatch(/missing required argument/i)
    })
})
