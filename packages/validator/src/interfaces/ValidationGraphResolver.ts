import { type PID, PublishedFDOGraph } from "@fdo-sdk/primitives"

export interface ValidationGraphResolver {
    resolveValidationGraph(pid: PID): Promise<PublishedFDOGraph>
}
