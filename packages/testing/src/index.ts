import { HandleNetResolver } from "@fdo-sdk/handle.net"

async function run() {
    const resolver = new HandleNetResolver()
    const sdk = await resolver.resolveRecord("21.11155/SDK")
    console.log("SDK", sdk)

    const profile = await resolver.resolveRecord(
        "21.11155/ProfileDefAvefiAgent",
    )
    console.log("Profile", profile)

    const hasName = await resolver.resolveRecord("21.11155/AttributeDefHasName")
    console.log("Attribute", hasName)

    const sameAs = await resolver.resolveRecord("21.11155/AttributeDefSameAs")
    console.log("sameAs", sameAs)

    const nullFdoType = await resolver.resolveRecord("0.FDO/Type")
    console.log("0.FDO/Type", nullFdoType)
}

run().then(() => {
    console.log("done")
})
