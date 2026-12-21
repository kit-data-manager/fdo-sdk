import { describe, expect, it } from "vitest"
import {
    assertIsComplete,
    DataAttribute,
    DefaultFDORecord,
    ProfileAttribute,
    TypeAttribute,
    type CompleteFDORecord,
    type PID,
    type ResolveAdapter,
} from "@fdo-sdk/core"
import { runResolve } from "../src/commands/resolve.js"
import type { CommandIO } from "../src/errors.js"

function completeRecord(pid: PID): CompleteFDORecord {
    const record = DefaultFDORecord.create(pid)
        .set(TypeAttribute, "0.FDO/Record")
        .set(DataAttribute, "self")
        .set(ProfileAttribute, "0.FDO/Record")
        .set("test/name", "Example")
    assertIsComplete(record)
    return record
}

class FakeAdapter implements ResolveAdapter {
    constructor(
        private readonly records: ReadonlyMap<PID, CompleteFDORecord>,
    ) {}

    resolveRecord(recordPID: PID): Promise<CompleteFDORecord | undefined> {
        return Promise.resolve(this.records.get(recordPID))
    }
}

class ThrowingAdapter implements ResolveAdapter {
    resolveRecord(): Promise<CompleteFDORecord | undefined> {
        return Promise.reject(new Error("network exploded"))
    }
}

function captureIO(): {
    io: CommandIO
    stdout: string[]
    stderr: string[]
} {
    const stdout: string[] = []
    const stderr: string[] = []
    return {
        io: {
            writeOut: (text) => {
                stdout.push(text)
            },
            writeErr: (text) => {
                stderr.push(text)
            },
        },
        stdout,
        stderr,
    }
}

describe("runResolve", () => {
    it("writes only JSON to stdout on success", async () => {
        const { io, stdout, stderr } = captureIO()
        const adapter = new FakeAdapter(
            new Map([["21.11155/SDK", completeRecord("21.11155/SDK")]]),
        )

        const exitCode = await runResolve("21.11155/SDK", {
            io,
            adapters: { "handle.net": () => adapter },
        })

        expect(exitCode).toBe(0)
        expect(stderr).toEqual([])
        const output = stdout.join("")
        expect(JSON.parse(output)).toEqual({
            "0.FDO/Type": "0.FDO/Record",
            "0.FDO/Data": "self",
            "0.FDO/Profile": "0.FDO/Record",
            "test/name": "Example",
        })
        expect(output).toBe(
            `${JSON.stringify(
                {
                    "0.FDO/Type": "0.FDO/Record",
                    "0.FDO/Data": "self",
                    "0.FDO/Profile": "0.FDO/Record",
                    "test/name": "Example",
                },
                null,
                2,
            )}\n`,
        )
    })

    it("rejects unsupported input", async () => {
        const { io, stdout, stderr } = captureIO()
        const adapter = new FakeAdapter(new Map())

        const exitCode = await runResolve("not a pid", {
            io,
            adapters: { "handle.net": () => adapter },
        })

        expect(exitCode).toBe(1)
        expect(stdout).toEqual([])
        expect(stderr.join("")).toMatch(/unsupported input/i)
    })

    it("reports missing records", async () => {
        const { io, stdout, stderr } = captureIO()
        const adapter = new FakeAdapter(new Map())

        const exitCode = await runResolve("21.11155/missing", {
            io,
            adapters: { "handle.net": () => adapter },
        })

        expect(exitCode).toBe(1)
        expect(stdout).toEqual([])
        expect(stderr.join("")).toContain("21.11155/missing")
        expect(stderr.join("")).toMatch(/not found/i)
    })

    it("reports adapter errors without rejecting", async () => {
        const { io, stdout, stderr } = captureIO()

        const exitCode = await runResolve("21.11155/SDK", {
            io,
            adapters: { "handle.net": () => new ThrowingAdapter() },
        })

        expect(exitCode).toBe(1)
        expect(stdout).toEqual([])
        expect(stderr.join("")).toContain("network exploded")
    })
})
