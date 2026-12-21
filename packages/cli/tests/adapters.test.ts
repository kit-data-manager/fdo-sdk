import { describe, expect, it } from "vitest"
import { classifyInput } from "../src/adapters.js"

function expectResolved(input: string, pid: string, adapter: string): void {
    const result = classifyInput(input)
    expect("error" in result).toBe(false)
    if ("error" in result) return
    expect(result.pid).toBe(pid)
    expect(result.adapter).toBe(adapter)
    expect(result.input).toBe(input)
}

function expectError(input: string): string {
    const result = classifyInput(input)
    expect("error" in result).toBe(true)
    if (!("error" in result)) return ""
    return result.error
}

describe("classifyInput", () => {
    it("classifies handle URLs", () => {
        expectResolved(
            "https://hdl.handle.net/21.11155/SDK",
            "21.11155/SDK",
            "handle.net",
        )
        expectResolved(
            "http://hdl.handle.net/21.11155/SDK",
            "21.11155/SDK",
            "handle.net",
        )
        expectResolved(
            "https://handle.net/21.11155/SDK",
            "21.11155/SDK",
            "handle.net",
        )
        expectResolved(
            "https://HDL.HANDLE.NET/21.11155/SDK",
            "21.11155/SDK",
            "handle.net",
        )
    })

    it("ignores query strings, fragments and trailing slashes", () => {
        expectResolved(
            "https://hdl.handle.net/21.11155/SDK?version=2#section",
            "21.11155/SDK",
            "handle.net",
        )
        expectResolved(
            "https://hdl.handle.net/21.11155/SDK/",
            "21.11155/SDK/",
            "handle.net",
        )
    })

    it("decodes percent-encoded URL paths", () => {
        expectResolved(
            "https://hdl.handle.net/10.1234/foo%20bar",
            "10.1234/foo bar",
            "handle.net",
        )
    })

    it("classifies bare handle PIDs", () => {
        expectResolved("21.11155/SDK", "21.11155/SDK", "handle.net")
        expectResolved(
            "10.1234/foo.bar/baz",
            "10.1234/foo.bar/baz",
            "handle.net",
        )
    })

    it("trims whitespace around inputs", () => {
        const result = classifyInput("  https://hdl.handle.net/21.11155/SDK \n")
        expect("error" in result).toBe(false)
        if ("error" in result) return
        expect(result.pid).toBe("21.11155/SDK")
        expect(result.input).toBe("  https://hdl.handle.net/21.11155/SDK \n")
    })

    it("rejects unsupported URLs", () => {
        expect(expectError("https://example.org/21.11155/SDK")).toMatch(
            /unsupported URL/,
        )
        expect(expectError("https://hdl.handle.net/")).toMatch(/empty|path/i)
    })

    it("rejects non-handle inputs", () => {
        expect(expectError("")).toMatch(/empty/i)
        expect(expectError("   ")).toMatch(/empty/i)
        expect(expectError("not a pid")).toMatch(/unsupported input/i)
        expect(expectError("21.11155")).toMatch(/unsupported input/i)
        expect(expectError("21.11155/")).toMatch(/unsupported input/i)
        expect(expectError("ftp://hdl.handle.net/21.11155/SDK")).toMatch(
            /unsupported input/i,
        )
    })
})
