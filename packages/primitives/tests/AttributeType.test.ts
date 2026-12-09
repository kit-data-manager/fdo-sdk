import { describe, it, expect, expectTypeOf } from "vitest"
import type { AttributeType } from "../src/index.js"

type AssignableToAttributeType<T> = Extract<T, AttributeType>

describe("AttributeType", () => {
    it("never allows symbols, because records are structured-cloned and JSON-serialized", () => {
        // `structuredClone`/`JSON.stringify` throw on symbols, so a symbol
        // must be a compile-time error at any nesting depth.
        expect(() => structuredClone({ secret: Symbol("nope") })).toThrow(
            DOMException,
        )
    })

    it("rejects a symbol directly", () => {
        expectTypeOf<AssignableToAttributeType<symbol>>().toBeNever()
    })

    it("rejects an object containing a symbol", () => {
        expectTypeOf<AssignableToAttributeType<{ secret: symbol }>>().toBeNever()
    })

    it("rejects an object containing a symbol at any nesting depth", () => {
        expectTypeOf<
            AssignableToAttributeType<{ outer: { inner: { secret: symbol } } }>
        >().toBeNever()
    })

    it("rejects an array of symbols", () => {
        expectTypeOf<AssignableToAttributeType<{ tags: symbol[] }>>().toBeNever()
    })

    it("rejects a symbol inside a multi-value array in an object", () => {
        expectTypeOf<
            AssignableToAttributeType<{ values: [string, symbol] }>
        >().toBeNever()
    })

    it("still accepts the primitive attribute values", () => {
        expectTypeOf<AssignableToAttributeType<string>>().toEqualTypeOf<string>()
        expectTypeOf<AssignableToAttributeType<number>>().toEqualTypeOf<number>()
        expectTypeOf<AssignableToAttributeType<boolean>>().toEqualTypeOf<
            boolean
        >()
    })

    it("still accepts JSON-serializable objects", () => {
        expectTypeOf<
            AssignableToAttributeType<{ name: string; count: number }>
        >().toEqualTypeOf<{ name: string; count: number }>()
    })

    it("still accepts objects with multi-value arrays", () => {
        expectTypeOf<AssignableToAttributeType<{ tags: string[] }>>().toEqualTypeOf<
            { tags: string[] }
        >()
    })

    it("still accepts nested objects", () => {
        expectTypeOf<
            AssignableToAttributeType<{ nested: { enabled: boolean } }>
        >().toEqualTypeOf<{ nested: { enabled: boolean } }>()
    })

    it("still accepts null as an object value", () => {
        expectTypeOf<AssignableToAttributeType<{ maybe: null }>>().toEqualTypeOf<{
            maybe: null
        }>()
    })
})
