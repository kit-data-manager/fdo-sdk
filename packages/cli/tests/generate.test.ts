import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { generate } from "@fdo-sdk/codegen"
import {
    PublishedFDOGraph,
    Profile,
    type CompleteFDORecord,
} from "@fdo-sdk/core"
import { runGenerate } from "../src/commands/generate.js"
import type { CommandIO } from "../src/errors.js"
import {
    attributeRecords,
    comboAttribute,
    definitionAdapter,
    FakeAdapter,
    isolatedAdapter,
    leafAttribute,
    placeholderRecord,
    profileRecords,
    testProfile,
} from "./fixtures.js"

interface CapturedIO {
    io: CommandIO
    stdout: string[]
    stderr: string[]
}

function captureIO(): CapturedIO {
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

function configText(
    file: string,
    pids: readonly string[],
    resolver = "handle.net",
): string {
    return `types:
  file: ${JSON.stringify(file)}
  resolvers:
    ${resolver}:
${pids.map((pid) => `      - ${JSON.stringify(pid)}`).join("\n")}
`
}

function codeFor(...records: CompleteFDORecord[]): string {
    const graph = new PublishedFDOGraph()
    for (const record of records) graph.addRecord(record)
    return generate(graph)
}

async function inTempDir(run: (dir: string) => Promise<void>): Promise<void> {
    const dir = await mkdtemp(path.join(os.tmpdir(), "fdo-sdk-cli-"))
    try {
        await run(dir)
    } finally {
        await rm(dir, { recursive: true, force: true })
    }
}

async function writeConfig(dir: string, content: string): Promise<void> {
    await writeFile(path.join(dir, "fdo-sdk.yaml"), content, "utf8")
}

const profileRecordsFixture = [
    ...attributeRecords(leafAttribute, comboAttribute),
    ...profileRecords(testProfile),
]

describe("runGenerate", () => {
    it("creates the configured file from codegen output", async () => {
        await inTempDir(async (dir) => {
            const { io, stdout, stderr } = captureIO()
            await writeConfig(dir, configText("defs.ts", ["21.11155/profile"]))
            const adapter = definitionAdapter(...profileRecordsFixture)

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(0)
            expect(stderr).toEqual([])
            expect(stdout.join("")).toContain("defs.ts")
            const content = await readFile(path.join(dir, "defs.ts"), "utf8")
            expect(content).toBe(codeFor(...profileRecordsFixture))
        })
    })

    it("overwrites an existing output file directly", async () => {
        await inTempDir(async (dir) => {
            const { io, stderr } = captureIO()
            await writeConfig(dir, configText("defs.ts", ["21.11155/profile"]))
            const output = path.join(dir, "defs.ts")
            await writeFile(output, "// previous content\n", "utf8")
            const adapter = definitionAdapter(...profileRecordsFixture)

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(0)
            expect(stderr).toEqual([])
            const content = await readFile(output, "utf8")
            expect(content).toBe(codeFor(...profileRecordsFixture))
            expect(content).not.toContain("previous content")
        })
    })

    it("supports fdo-sdk.yml config files", async () => {
        await inTempDir(async (dir) => {
            const { io } = captureIO()
            await writeFile(
                path.join(dir, "fdo-sdk.yml"),
                configText("defs.ts", ["21.11155/profile"]),
                "utf8",
            )
            const adapter = definitionAdapter(...profileRecordsFixture)

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(0)
            expect(await readFile(path.join(dir, "defs.ts"), "utf8")).toBe(
                codeFor(...profileRecordsFixture),
            )
        })
    })

    it("merges multiple configured PIDs into one deduplicated graph and reuses the adapter", async () => {
        await inTempDir(async (dir) => {
            const { io, stderr } = captureIO()
            await writeConfig(
                dir,
                configText("defs.ts", ["21.11155/p1", "21.11155/p2"]),
            )
            const profile1 = Profile.make({
                pid: "21.11155/p1",
                name: "P1",
                attributes: [leafAttribute],
            })
            const profile2 = Profile.make({
                pid: "21.11155/p2",
                name: "P2",
                attributes: [leafAttribute, comboAttribute],
            })
            const records = [
                ...attributeRecords(leafAttribute, comboAttribute),
                ...profileRecords(profile1, profile2),
            ]
            const adapter = definitionAdapter(...records)
            let factoryCalls = 0

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: {
                    "handle.net": () => {
                        factoryCalls++
                        return adapter
                    },
                },
            })

            expect(exitCode).toBe(0)
            expect(stderr).toEqual([])
            expect(factoryCalls).toBe(1)
            const content = await readFile(path.join(dir, "defs.ts"), "utf8")
            expect(content.match(/const attribute_\d+ =/g)?.length).toBe(2)
            expect(content).toContain('"21.11155/p1"')
            expect(content).toContain('"21.11155/p2"')
        })
    })

    it("rejects a record that is not an attribute or profile definition", async () => {
        await inTempDir(async (dir) => {
            const { io, stderr } = captureIO()
            await writeConfig(dir, configText("defs.ts", ["21.11155/plain"]))
            const output = path.join(dir, "defs.ts")
            const adapter = isolatedAdapter(placeholderRecord("21.11155/plain"))

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(1)
            expect(stderr.join("")).toContain("21.11155/plain")
            expect(stderr.join("")).toMatch(
                /not an FDO attribute or profile definition/i,
            )
            await expect(readFile(output, "utf8")).rejects.toThrow(/ENOENT/)
        })
    })

    it("writes valid definitions but exits 1 when some PIDs fail", async () => {
        await inTempDir(async (dir) => {
            const { io, stderr } = captureIO()
            await writeConfig(
                dir,
                configText("defs.ts", ["21.11155/profile", "21.11155/plain"]),
            )
            const adapter = definitionAdapter(...profileRecordsFixture).add(
                placeholderRecord("21.11155/plain"),
            )

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(1)
            expect(stderr.join("")).toContain("21.11155/plain")
            expect(await readFile(path.join(dir, "defs.ts"), "utf8")).toBe(
                codeFor(...profileRecordsFixture),
            )
        })
    })

    it("checks that configured definition records exist", async () => {
        await inTempDir(async (dir) => {
            const { io, stderr } = captureIO()
            await writeConfig(dir, configText("defs.ts", ["21.11155/missing"]))
            const output = path.join(dir, "defs.ts")
            const adapter = new FakeAdapter()

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(1)
            expect(stderr.join("")).toContain("21.11155/missing")
            expect(stderr.join("")).toMatch(/not found/i)
            await expect(readFile(output, "utf8")).rejects.toThrow(/ENOENT/)
        })
    })

    it("leaves the output file untouched when all PIDs fail", async () => {
        await inTempDir(async (dir) => {
            const { io, stderr } = captureIO()
            await writeConfig(
                dir,
                configText("defs.ts", ["21.11155/plain", "21.11155/missing"]),
            )
            const output = path.join(dir, "defs.ts")
            await writeFile(output, "keep me\n", "utf8")
            const adapter = isolatedAdapter(placeholderRecord("21.11155/plain"))

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(1)
            expect(stderr.join("")).toContain("21.11155/plain")
            expect(stderr.join("")).toContain("21.11155/missing")
            expect(await readFile(output, "utf8")).toBe("keep me\n")
        })
    })

    it("fails clearly when the config file is missing", async () => {
        await inTempDir(async (dir) => {
            const { io, stderr } = captureIO()
            const adapter = definitionAdapter(...profileRecordsFixture)

            const exitCode = await runGenerate({
                io,
                cwd: dir,
                adapters: { "handle.net": () => adapter },
            })

            expect(exitCode).toBe(1)
            expect(stderr.join("")).toMatch(/config file not found/i)
            expect(stderr.join("")).toContain("fdo-sdk.yaml")
            expect(stderr.join("")).toContain("fdo-sdk.yml")
        })
    })

    it("fails clearly when config or output is invalid", async () => {
        await inTempDir(async (dir) => {
            await writeConfig(dir, "types: [broken\n")

            const invalidConfig = captureIO()
            const adapter = definitionAdapter(...profileRecordsFixture)
            expect(
                await runGenerate({
                    io: invalidConfig.io,
                    cwd: dir,
                    adapters: { "handle.net": () => adapter },
                }),
            ).toBe(1)
            expect(invalidConfig.stderr.join("")).toMatch(/invalid YAML/i)

            await writeConfig(
                dir,
                configText("missing/defs.ts", ["21.11155/profile"]),
            )

            const missingDirectory = captureIO()
            expect(
                await runGenerate({
                    io: missingDirectory.io,
                    cwd: dir,
                    adapters: { "handle.net": () => adapter },
                }),
            ).toBe(1)
            expect(missingDirectory.stderr.join("")).toMatch(
                /directory|does not exist/i,
            )
            await expect(
                readFile(path.join(dir, "missing", "defs.ts"), "utf8"),
            ).rejects.toThrow(/ENOENT/)
        })
    })
})
