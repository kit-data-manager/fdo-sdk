import {
    createServer,
    type IncomingMessage,
    type Server,
    type ServerResponse,
} from "node:http"
import {
    defaultIO,
    errorMessage,
    reportError,
    type CommandIO,
} from "../errors.js"
import { INSPECT_PAGE } from "../inspect/page.js"

export interface InspectOptions {
    readonly host: string
    readonly port: number
}

export interface InspectDeps {
    readonly io?: CommandIO
}

export function createInspectServer(): Server {
    return createServer((request, response) => {
        handleRequest(request, response)
    })
}

function handleRequest(
    request: IncomingMessage,
    response: ServerResponse,
): void {
    const method = request.method ?? "GET"
    let pathname: string
    try {
        pathname = new URL(request.url ?? "/", "http://localhost").pathname
    } catch {
        sendText(response, 404, "Not found\n")
        return
    }

    if (
        (method === "GET" || method === "HEAD") &&
        (pathname === "/" || pathname === "/index.html")
    ) {
        const body = method === "HEAD" ? "" : INSPECT_PAGE
        response.writeHead(200, {
            "content-type": "text/html; charset=utf-8",
            "content-length": Buffer.byteLength(INSPECT_PAGE),
        })
        response.end(body)
        return
    }

    if (method === "HEAD") {
        response.writeHead(404, {
            "content-type": "text/plain; charset=utf-8",
        })
        response.end()
        return
    }

    sendText(response, 404, "Not found\n")
}

function sendText(
    response: ServerResponse,
    statusCode: number,
    body: string,
): void {
    response.writeHead(statusCode, {
        "content-type": "text/plain; charset=utf-8",
        "content-length": Buffer.byteLength(body),
    })
    response.end(body)
}

export async function runInspect(
    options: InspectOptions,
    deps: InspectDeps = {},
): Promise<number> {
    const io = deps.io ?? defaultIO()
    if (
        !Number.isInteger(options.port) ||
        options.port < 0 ||
        options.port > 65535
    ) {
        reportError(io, "port must be an integer between 0 and 65535")
        return 1
    }

    const server = createInspectServer()
    try {
        await new Promise<void>((resolve, reject) => {
            const onError = (error: Error): void => {
                server.off("listening", onListening)
                reject(
                    new Error(
                        `could not start inspector server on http://${options.host}:${options.port}: ${error.message}`,
                    ),
                )
            }
            const onListening = (): void => {
                server.off("error", onError)
                resolve()
            }
            server.once("error", onError)
            server.once("listening", onListening)
            server.listen(options.port, options.host)
        })
    } catch (error) {
        reportError(io, errorMessage(error))
        return 1
    }

    const address = server.address()
    const port =
        typeof address === "object" && address !== null
            ? address.port
            : options.port
    io.writeOut(
        `FDO SDK inspector (WIP) listening on http://${options.host}:${port}\n`,
    )
    return 0
}
