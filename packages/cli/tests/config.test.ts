import { mkdtemp, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { CONFIG_FILENAMES, loadConfig, parseConfig } from "../src/config.js"

async function inTempDir(run: (dir: string) => Promise<void>): Promise<void> {
    const dir = await mkdtemp(path.join(os.tmpdir(), "fdo-sdk-cli-"))
    try {
        await run(dir)
    } finally {
        await rm(dir, { recursive: true, force: true })
    }
}

describe("parseConfig", () => {
    it("parses types file and handle.net PIDs", () => {
        const config = parseConfig(
            `types:
  file: "sdk/types.ts"
  resolvers:
    handle.net:
      - 10.50/500
      - test/test
`,
            "fdo-sdk.yaml",
        )

        expect(config.types.file).toBe("sdk/types.ts")
        expect(config.types.resolvers["handle.net"]).toEqual([
            "10.50/500",
            "test/test",
        ])
    })

    it("trims string values", () => {
        const config = parseConfig(
            `types:
  file: " sdk/types.ts "
  resolvers:
    handle.net:
      - " 10.50/500 "
`,
            "fdo-sdk.yaml",
        )

        expect(config.types.file).toBe("sdk/types.ts")
        expect(config.types.resolvers["handle.net"]).toEqual(["10.50/500"])
    })

    it("rejects invalid YAML", () => {
        expect(() =>
            parseConfig("types:\n  file: [unterminated\n", "fdo-sdk.yaml"),
        ).toThrow(/invalid YAML/i)
    })

    it("rejects missing or invalid sections", () => {
        expect(() => parseConfig("", "fdo-sdk.yaml")).toThrow(
            /top-level mapping/i,
        )
        expect(() => parseConfig("other: true\n", "fdo-sdk.yaml")).toThrow(
            /"types"/,
        )
        expect(() =>
            parseConfig("types:\n  resolvers: {}\n", "fdo-sdk.yaml"),
        ).toThrow(/"types\.file"/)
        expect(() =>
            parseConfig('types:\n  file: "out.ts"\n', "fdo-sdk.yaml"),
        ).toThrow(/"types\.resolvers"/)
    })

    it("rejects unsupported resolvers and malformed PID lists", () => {
        expect(() =>
            parseConfig(
                `types:
  file: out.ts
  resolvers:
    other.net:
      - test/test
`,
                "fdo-sdk.yaml",
            ),
        ).toThrow(/unsupported resolver "other\.net"/i)

        expect(() =>
            parseConfig(
                `types:
  file: out.ts
  resolvers:
    handle.net: test/test
`,
                "fdo-sdk.yaml",
            ),
        ).toThrow(/must be a list/i)

        expect(() =>
            parseConfig(
                `types:
  file: out.ts
  resolvers:
    handle.net:
      - 10.50/500
      - ""
`,
                "fdo-sdk.yaml",
            ),
        ).toThrow(/non-empty string PID/i)

        expect(() =>
            parseConfig(
                `types:
  file: out.ts
  resolvers:
    handle.net:
      - 123
`,
                "fdo-sdk.yaml",
            ),
        ).toThrow(/non-empty string PID/i)
    })
})

describe("loadConfig", () => {
    it("loads fdo-sdk.yaml", async () => {
        await inTempDir(async (dir) => {
            const configPath = path.join(dir, "fdo-sdk.yaml")
            await writeFile(
                configPath,
                `types:
  file: out.ts
  resolvers:
    handle.net:
      - 10.50/500
`,
                "utf8",
            )

            const loaded = await loadConfig(dir)

            expect(loaded.path).toBe(configPath)
            expect(loaded.config.types.file).toBe("out.ts")
        })
    })

    it("falls back to fdo-sdk.yml and prefers .yaml when both exist", async () => {
        await inTempDir(async (dir) => {
            await writeFile(
                path.join(dir, "fdo-sdk.yml"),
                `types:
  file: yml.ts
  resolvers:
    handle.net: []
`,
                "utf8",
            )

            const ymlLoaded = await loadConfig(dir)
            expect(ymlLoaded.config.types.file).toBe("yml.ts")

            await writeFile(
                path.join(dir, "fdo-sdk.yaml"),
                `types:
  file: yaml.ts
  resolvers:
    handle.net: []
`,
                "utf8",
            )

            const yamlLoaded = await loadConfig(dir)
            expect(yamlLoaded.config.types.file).toBe("yaml.ts")
        })
    })

    it("reports a missing config file", async () => {
        await inTempDir(async (dir) => {
            await expect(loadConfig(dir)).rejects.toThrow(
                new RegExp(CONFIG_FILENAMES.join("|")),
            )
        })
    })
})
