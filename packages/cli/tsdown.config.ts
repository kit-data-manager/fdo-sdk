import { defineConfig } from "tsdown"

export default defineConfig({
    entry: ["./src/index.ts"],
    exports: {
        bin: {
            "fdo-sdk": "./src/index.ts",
        },
    },
})
