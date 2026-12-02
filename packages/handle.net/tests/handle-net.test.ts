import { afterEach, describe, expect, it, vi } from "vitest"
import { isComplete } from "@fdo-sdk/primitives"
import {
    HandleNetResolver,
    type HandleNetFetch,
    type HandleNetFetchInit,
    type HandleNetFetchResponse,
} from "../src/index.js"

const sampleHandle = {
    responseCode: 1,
    handle: "21.11155/SDK",
    values: [
        {
            index: 1,
            type: "21.11101/Type",
            data: {
                format: "string",
                value: "21.11155/AttributeDefAgentType",
            },
            ttl: 86400,
            timestamp: "2026-11-05T08:55:12Z",
        },
        {
            index: 2,
            type: "21.11101/Profile",
            data: { format: "string", value: "21.11155/ProfileDefAvefiAgent" },
            ttl: 86400,
            timestamp: "2026-11-05T08:55:12Z",
        },
        {
            index: 3,
            type: "21.11101/Data",
            data: { format: "string", value: "self" },
            ttl: 86400,
            timestamp: "2026-11-05T08:55:12Z",
        },
        {
            index: 4,
            type: "21.11155/AttributeDefHasName",
            data: {
                format: "string",
                value: "Stiftung Deutsche Kinemathek - Museum für Film und Fernsehen",
            },
            ttl: 86400,
            timestamp: "2026-11-05T08:55:12Z",
        },
        {
            index: 5,
            type: "21.11155/AttributeDefAgentType",
            data: { format: "string", value: "CorporateBody" },
            ttl: 86400,
            timestamp: "2026-11-05T08:55:12Z",
        },
        {
            index: 6,
            type: "21.11155/AttributeDefSameAs",
            data: {
                format: "string",
                value: '{"21.11155/AttributeDefCategory":"avefi:ISILResource"}',
            },
            ttl: 86400,
            timestamp: "2026-11-05T08:55:12Z",
        },
        {
            index: 100,
            type: "HS_ADMIN",
            data: {
                format: "admin",
                value: {
                    handle: "0.NA/21.11155",
                    index: 300,
                    permissions: "111111111111",
                },
            },
            ttl: 86400,
            timestamp: "2026-11-05T08:55:12Z",
        },
    ],
}

function jsonResponse(body: unknown, status = 200): HandleNetFetchResponse {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
    }
}

function respondingWith(body: unknown, status = 200): HandleNetFetch {
    return async () => jsonResponse(body, status)
}

describe("HandleNetResolver", () => {
    describe("resolveRecord", () => {
        it("resolves a handle from handle.net to a complete FDO record", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith(sampleHandle),
            })

            const record = await resolver.resolveRecord("21.11155/SDK")

            expect(record).toBeDefined()
            expect(isComplete(record!)).toBe(true)
            expect(record!.PID).toBe("21.11155/SDK")
        })

        it("translates the legacy 21.11101 attributes to 0.FDO attributes", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith(sampleHandle),
            })

            const record = await resolver.resolveRecord("21.11155/SDK")

            expect(record!.get("0.FDO/Type")).toBe(
                "21.11155/AttributeDefAgentType",
            )
            expect(record!.get("0.FDO/Profile")).toBe(
                "21.11155/ProfileDefAvefiAgent",
            )
            expect(record!.get("0.FDO/Data")).toBe("self")
            expect(record!.get("21.11101/Type")).toBeUndefined()
            expect(record!.get("21.11101/Profile")).toBeUndefined()
            expect(record!.get("21.11101/Data")).toBeUndefined()
        })

        it("keeps community attributes exactly as they are published", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith(sampleHandle),
            })

            const record = await resolver.resolveRecord("21.11155/SDK")

            expect(record!.get("21.11155/AttributeDefHasName")).toBe(
                "Stiftung Deutsche Kinemathek - Museum für Film und Fernsehen",
            )
            expect(record!.get("21.11155/AttributeDefAgentType")).toBe(
                "CorporateBody",
            )
            expect(record!.get("21.11155/AttributeDefSameAs")).toBe(
                '{"21.11155/AttributeDefCategory":"avefi:ISILResource"}',
            )
        })

        it("skips handle system values", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith(sampleHandle),
            })

            const record = await resolver.resolveRecord("21.11155/SDK")

            expect(record!.has("HS_ADMIN")).toBe(false)
            expect(record!.getAll().has("HS_ADMIN")).toBe(false)
        })

        it("keeps handles that already use the 0.FDO namespace unchanged", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "0.EXAMPLE/record",
                    values: [
                        {
                            type: "0.FDO/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                        {
                            type: "0.FDO/Profile",
                            data: {
                                format: "string",
                                value: "0.EXAMPLE/Profile",
                            },
                        },
                        {
                            type: "0.FDO/Data",
                            data: { format: "string", value: "self" },
                        },
                    ],
                }),
            })

            const record = await resolver.resolveRecord("0.EXAMPLE/record")

            expect(record!.get("0.FDO/Type")).toBe("0.EXAMPLE/Type")
            expect(record!.get("0.FDO/Profile")).toBe("0.EXAMPLE/Profile")
            expect(record!.get("0.FDO/Data")).toBe("self")
        })

        it("collects repeated attributes into an array", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "0.EXAMPLE/record",
                    values: [
                        {
                            type: "0.FDO/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                        {
                            type: "0.FDO/Profile",
                            data: {
                                format: "string",
                                value: "0.EXAMPLE/Profile",
                            },
                        },
                        {
                            type: "0.FDO/Data",
                            data: { format: "string", value: "self" },
                        },
                        {
                            type: "0.EXAMPLE/creator",
                            data: { format: "string", value: "Alice" },
                        },
                        {
                            type: "0.EXAMPLE/creator",
                            data: { format: "string", value: "Bob" },
                        },
                    ],
                }),
            })

            const record = await resolver.resolveRecord("0.EXAMPLE/record")

            expect(record!.get("0.EXAMPLE/creator")).toEqual(["Alice", "Bob"])
        })

        it("returns undefined when the handle does not exist", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith(
                    {
                        responseCode: 100,
                        handle: "21.11155/DOES_NOT_EXIST",
                    },
                    404,
                ),
            })

            await expect(
                resolver.resolveRecord("21.11155/DOES_NOT_EXIST"),
            ).resolves.toBeUndefined()
        })

        it("returns undefined for a response code 100 even with HTTP 200", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 100,
                    handle: "21.11155/DOES_NOT_EXIST",
                }),
            })

            await expect(
                resolver.resolveRecord("21.11155/DOES_NOT_EXIST"),
            ).resolves.toBeUndefined()
        })

        it("throws when the handle exists but is not a complete FDO record", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "21.11155/incomplete",
                    values: [
                        {
                            type: "21.11101/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                    ],
                }),
            })

            await expect(
                resolver.resolveRecord("21.11155/incomplete"),
            ).rejects.toThrow(/does not describe a complete FDO record/)
        })

        it("throws when the handle API returns an error response code", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 2,
                    message: "bad request",
                }),
            })

            await expect(
                resolver.resolveRecord("21.11155/SDK"),
            ).rejects.toThrow(/response code 2 \(bad request\)/)
        })

        it("throws when the handle API request fails", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({}, 500),
            })

            await expect(
                resolver.resolveRecord("21.11155/SDK"),
            ).rejects.toThrow(/failed with status 500/)
        })

        it("throws when the handle API returns invalid JSON", async () => {
            const resolver = new HandleNetResolver({
                fetch: async () => ({
                    ok: true,
                    status: 200,
                    json: async () => {
                        throw new Error("not JSON")
                    },
                }),
            })

            await expect(
                resolver.resolveRecord("21.11155/SDK"),
            ).rejects.toThrow(/returned invalid JSON/)
        })

        it("throws when the handle API returns an unexpected response", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({ handle: "21.11155/SDK" }),
            })

            await expect(
                resolver.resolveRecord("21.11155/SDK"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("wraps network failures", async () => {
            const resolver = new HandleNetResolver({
                fetch: async () => {
                    throw new Error("offline")
                },
            })

            await expect(
                resolver.resolveRecord("21.11155/SDK"),
            ).rejects.toThrow(/Failed to resolve handle 21.11155\/SDK/)
        })
    })

    describe("requests", () => {
        it("requests the handle from the default API with a JSON accept header", async () => {
            let requestedUrl: string | undefined
            let requestedInit: HandleNetFetchInit | undefined

            const fetch: HandleNetFetch = async (url, init) => {
                requestedUrl = url
                requestedInit = init
                return jsonResponse(sampleHandle)
            }

            const resolver = new HandleNetResolver({ fetch })
            await resolver.resolveRecord("21.11155/SDK")

            expect(requestedUrl).toBe(
                "https://hdl.handle.net/api/handles/21.11155%2FSDK",
            )
            expect(requestedInit?.headers?.accept).toBe("application/json")
        })

        it("uses a custom base URL and removes trailing slashes", async () => {
            let requestedUrl: string | undefined
            const fetch: HandleNetFetch = async (url) => {
                requestedUrl = url
                return jsonResponse(sampleHandle)
            }

            const resolver = new HandleNetResolver({
                baseUrl: "https://handle.example.org/api/handles/",
                fetch,
            })
            await resolver.resolveRecord("21.11155/SDK")

            expect(requestedUrl).toBe(
                "https://handle.example.org/api/handles/21.11155%2FSDK",
            )
        })

        it("supports replacing the attribute aliases", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "0.EXAMPLE/record",
                    values: [
                        {
                            type: "0.FDO/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                        {
                            type: "0.FDO/Profile",
                            data: {
                                format: "string",
                                value: "0.EXAMPLE/Profile",
                            },
                        },
                        {
                            type: "0.FDO/Data",
                            data: { format: "string", value: "self" },
                        },
                        {
                            type: "21.11155/AttributeDefHasName",
                            data: { format: "string", value: "Alice" },
                        },
                    ],
                }),
                attributeAliases: {
                    "21.11155/AttributeDefHasName": "0.EXAMPLE/name",
                },
            })

            const record = await resolver.resolveRecord("0.EXAMPLE/record")

            expect(record!.get("0.EXAMPLE/name")).toBe("Alice")
            expect(record!.get("21.11155/AttributeDefHasName")).toBeUndefined()
        })

        it("keeps all attribute PIDs when the aliases are empty", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "0.EXAMPLE/record",
                    values: [
                        {
                            type: "0.FDO/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                        {
                            type: "0.FDO/Profile",
                            data: {
                                format: "string",
                                value: "0.EXAMPLE/Profile",
                            },
                        },
                        {
                            type: "0.FDO/Data",
                            data: { format: "string", value: "self" },
                        },
                        {
                            type: "21.11101/Name",
                            data: { format: "string", value: "record" },
                        },
                    ],
                }),
                attributeAliases: {},
            })

            const record = await resolver.resolveRecord("0.EXAMPLE/record")

            expect(record!.get("21.11101/Name")).toBe("record")
        })
    })

    describe("response validation", () => {
        it("uses the requested PID when the response does not contain one", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    values: [
                        {
                            type: "0.FDO/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                        {
                            type: "0.FDO/Profile",
                            data: {
                                format: "string",
                                value: "0.EXAMPLE/Profile",
                            },
                        },
                        {
                            type: "0.FDO/Data",
                            data: { format: "string", value: "self" },
                        },
                    ],
                }),
            })

            const record = await resolver.resolveRecord("0.EXAMPLE/record")

            expect(record!.PID).toBe("0.EXAMPLE/record")
        })

        it("throws for a handle without values", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "0.EXAMPLE/empty",
                }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/empty"),
            ).rejects.toThrow(/does not describe a complete FDO record/)
        })

        it("throws when the response message is not a string", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 2,
                    message: 42,
                }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("throws when the response values are not an array", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    values: "not an array",
                }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("throws when the response is not an object", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith(null),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("throws when a handle value has no type", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    values: [{ data: { format: "string", value: "x" } }],
                }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("throws when a handle value is not an object", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    values: [42],
                }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("throws when a handle value has no data", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    values: [{ type: "0.FDO/Type" }],
                }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("throws when a handle value is malformed", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    values: [{ type: "0.FDO/Type", data: null }],
                }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/returned an unexpected response/)
        })

        it("throws for an error response code without a message", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({ responseCode: 3 }),
            })

            await expect(
                resolver.resolveRecord("0.EXAMPLE/record"),
            ).rejects.toThrow(/response code 3$/)
        })

        it("skips values that are not attribute values", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "0.EXAMPLE/record",
                    values: [
                        {
                            type: "0.FDO/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                        {
                            type: "0.FDO/Profile",
                            data: {
                                format: "string",
                                value: "0.EXAMPLE/Profile",
                            },
                        },
                        {
                            type: "0.FDO/Data",
                            data: { format: "string", value: "self" },
                        },
                        {
                            type: "0.EXAMPLE/json",
                            data: { format: "string", value: { nested: true } },
                        },
                    ],
                }),
            })

            const record = await resolver.resolveRecord("0.EXAMPLE/record")

            expect(record!.has("0.EXAMPLE/json")).toBe(false)
        })

        it("accepts numeric and boolean attribute values", async () => {
            const resolver = new HandleNetResolver({
                fetch: respondingWith({
                    responseCode: 1,
                    handle: "0.EXAMPLE/record",
                    values: [
                        {
                            type: "0.FDO/Type",
                            data: { format: "string", value: "0.EXAMPLE/Type" },
                        },
                        {
                            type: "0.FDO/Profile",
                            data: {
                                format: "string",
                                value: "0.EXAMPLE/Profile",
                            },
                        },
                        {
                            type: "0.FDO/Data",
                            data: { format: "string", value: "self" },
                        },
                        {
                            type: "0.EXAMPLE/count",
                            data: { format: "string", value: 3 },
                        },
                        {
                            type: "0.EXAMPLE/flag",
                            data: { format: "string", value: true },
                        },
                    ],
                }),
            })

            const record = await resolver.resolveRecord("0.EXAMPLE/record")

            expect(record!.get("0.EXAMPLE/count")).toBe(3)
            expect(record!.get("0.EXAMPLE/flag")).toBe(true)
        })
    })

    describe("global fetch", () => {
        afterEach(() => {
            vi.unstubAllGlobals()
        })

        it("uses the global fetch by default", async () => {
            vi.stubGlobal("fetch", async () => jsonResponse(sampleHandle))

            const resolver = new HandleNetResolver()
            const record = await resolver.resolveRecord("21.11155/SDK")

            expect(record!.PID).toBe("21.11155/SDK")
        })

        it("throws when no global fetch is available", async () => {
            vi.stubGlobal("fetch", undefined)

            const resolver = new HandleNetResolver()

            await expect(
                resolver.resolveRecord("21.11155/SDK"),
            ).rejects.toThrow(/Failed to resolve handle 21.11155\/SDK/)
        })
    })
})
