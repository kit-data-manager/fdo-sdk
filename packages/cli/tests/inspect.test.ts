import { describe, expect, it } from "vitest"
import { createInspectServer, runInspect } from "../src/commands/inspect.js"
import type { CommandIO } from "../src/errors.js"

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

async function withInspectorServer(
    run: (baseUrl: string) => Promise<void>,
): Promise<void> {
    const server = createInspectServer()
    await new Promise<void>((resolve, reject) => {
        server.once("error", reject)
        server.listen(0, "127.0.0.1", () => {
            resolve()
        })
    })
    try {
        const address = server.address()
        if (address === null || typeof address === "string") {
            throw new Error("expected a TCP address")
        }
        await run(`http://127.0.0.1:${address.port}`)
    } finally {
        await new Promise<void>((resolve) => {
            server.close(() => {
                resolve()
            })
            server.closeAllConnections()
        })
    }
}

describe("createInspectServer", () => {
    it("serves the WIP page on /", async () => {
        await withInspectorServer(async (baseUrl) => {
            const response = await fetch(`${baseUrl}/`)

            expect(response.status).toBe(200)
            expect(response.headers.get("content-type") ?? "").toContain(
                "text/html",
            )
            const body = await response.text()
            expect(body).toContain("FDO SDK Inspector")
            expect(body).toContain("WIP")
        })
    })

    it("serves the page on /index.html", async () => {
        await withInspectorServer(async (baseUrl) => {
            const response = await fetch(`${baseUrl}/index.html`)

            expect(response.status).toBe(200)
            expect(await response.text()).toContain("WIP")
        })
    })

    it("returns 404 for other paths", async () => {
        await withInspectorServer(async (baseUrl) => {
            const response = await fetch(`${baseUrl}/missing`)

            expect(response.status).toBe(404)
            expect(response.headers.get("content-type") ?? "").toContain(
                "text/plain",
            )
        })
    })

    it("answers HEAD / without a body", async () => {
        await withInspectorServer(async (baseUrl) => {
            const response = await fetch(`${baseUrl}/`, { method: "HEAD" })

            expect(response.status).toBe(200)
            expect(response.headers.get("content-type") ?? "").toContain(
                "text/html",
            )
            expect(await response.text()).toBe("")
        })
    })

    it("rejects an invalid port", async () => {
        const { io, stderr } = captureIO()

        const exitCode = await runInspect(
            { host: "127.0.0.1", port: -1 },
            { io },
        )

        expect(exitCode).toBe(1)
        expect(stderr.join("")).toMatch(/port/i)
    })

    it("reports a listen error when the port is already in use", async () => {
        const blockingServer = createInspectServer()
        await new Promise<void>((resolve, reject) => {
            blockingServer.once("error", reject)
            blockingServer.listen(0, "127.0.0.1", () => {
                resolve()
            })
        })
        try {
            const address = blockingServer.address()
            if (address === null || typeof address === "string") {
                throw new Error("expected a TCP address")
            }
            const { io, stderr } = captureIO()

            const exitCode = await runInspect(
                { host: "127.0.0.1", port: address.port },
                { io },
            )

            expect(exitCode).toBe(1)
            expect(stderr.join("")).toMatch(/could not start inspector server/i)
        } finally {
            await new Promise<void>((resolve) => {
                blockingServer.close(() => {
                    resolve()
                })
                blockingServer.closeAllConnections()
            })
        }
    })
})
