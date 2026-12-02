import { describe, expect, it } from "vitest"
import { generate } from "../src/index.js"

describe("generate", () => {
    it("throws because the package is not implemented yet", () => {
        expect(() => generate({})).toThrow(
            "@fdo-sdk/codegen: generate() is not implemented yet",
        )
    })
})
