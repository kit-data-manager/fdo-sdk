import type { NumericInterval } from "./types.js"

/**
 * Parse a numeric interval constraint in the form `[a, b]`, `(a, b)`, `[a, b)`
 * or `(a, b]`. Returns `undefined` for strings that do not match the format.
 * @param interval The interval constraint as written on an attribute.
 */
export function parseNumericInterval(
    interval: string,
): NumericInterval | undefined {
    const match =
        /^([\[(])\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*([0-9]+(?:\.[0-9]+)?)\s*([\])])$/.exec(
            interval,
        )
    if (match === null) return undefined
    const open = match[1]!
    const minRaw = match[2]!
    const maxRaw = match[3]!
    const close = match[4]!
    return {
        min: Number(minRaw),
        max: Number(maxRaw),
        minInclusive: open === "[",
        maxInclusive: close === "]",
    }
}
