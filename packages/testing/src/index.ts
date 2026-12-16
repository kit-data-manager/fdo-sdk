import { HandleNetResolver } from "@fdo-sdk/handle.net"
import { DefaultValidator } from "@fdo-sdk/validator"
import { DefaultRecordConverter } from "@fdo-sdk/conversion"
import { DefaultGraphResolver } from "@fdo-sdk/primitives"

async function run() {
    const resolver = new HandleNetResolver()
    const validator = new DefaultValidator(resolver)
    const sdk = await resolver.resolveRecord("21.11155/SDK")
    if (sdk) {
        console.time("Resolve validation graph")
        const validationGraph =
            await DefaultGraphResolver.resolveTransitiveClosure(
                resolver,
                sdk.PID,
            )
        console.timeEnd("Resolve validation graph")

        console.time("Convert")
        const attrDefIt = validationGraph.get("21.11155/ProfileDefAvefiAgent")!
        const converted = new DefaultRecordConverter().recordToProfile(
            attrDefIt,
            validationGraph,
        )
        console.timeEnd("Convert")

        console.time("Validate")
        const results = await validator.validate(sdk)

        console.timeEnd("Validate")
    }
}

run().then(() => {
    console.log("done")
})
