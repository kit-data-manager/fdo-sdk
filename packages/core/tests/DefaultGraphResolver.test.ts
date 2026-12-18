import { describe, expect, it } from "vitest"
import {
    AllowedAttributeInAttrRefAttribute,
    AllowedAttributeInCombinationAttribute,
    AllowedAttributeInUnionAttribute,
    AllowedProfileInProfileRefAttribute,
    assertIsComplete,
    AttributeAttribute,
    AttributeDefAttrRefProfile,
    AttributeDefCombProfile,
    AttributeDefProfile,
    AttributeDefProfileRefProfile,
    AttributeDefUnionProfile,
    type CompleteFDORecord,
    DataAttribute,
    DefaultFDORecord,
    DefaultGraphResolver,
    ExtendsAttribute,
    type PID,
    ProfileAttribute,
    ProfileDefProfile,
    type ResolveAdapter,
    TypeAttribute,
} from "../src/index.js"

type ProfileAttributeEntry = string | Record<string, string | string[]>

class InMemoryAdapter implements ResolveAdapter {
    readonly records = new Map<PID, CompleteFDORecord>()
    readonly requests: PID[] = []

    resolveRecord(recordPID: PID): Promise<CompleteFDORecord | undefined> {
        this.requests.push(recordPID)
        return Promise.resolve(this.records.get(recordPID))
    }

    add(...records: CompleteFDORecord[]): this {
        for (const record of records) {
            this.records.set(record.PID, record)
        }
        return this
    }
}

function plainRecord(pid: PID): CompleteFDORecord {
    const record = DefaultFDORecord.create(pid)
        .set(TypeAttribute, "0.FDO/Record")
        .set(DataAttribute, "self")
        .set(ProfileAttribute, "0.FDO/Record")
    assertIsComplete(record)
    return record
}

function rootRecord(
    pid: PID,
    profile: PID | PID[] = "profile/root",
): CompleteFDORecord {
    const record = DefaultFDORecord.create(pid)
        .set(TypeAttribute, "0.FDO/Record")
        .set(DataAttribute, "self")
        .set(ProfileAttribute, profile)
    assertIsComplete(record)
    return record
}

function profileDefinition(
    pid: PID,
    attributes?: ProfileAttributeEntry[],
    parents?: PID | PID[],
): CompleteFDORecord {
    const record = DefaultFDORecord.create(pid)
        .set(TypeAttribute, "0.FDO/Profile")
        .set(DataAttribute, "self")
        .set(ProfileAttribute, ProfileDefProfile.pid)
    if (attributes !== undefined)
        record.set(AttributeAttribute.pid, attributes)
    if (parents !== undefined) record.set(ExtendsAttribute, parents)
    assertIsComplete(record)
    return record
}

function attributeDefinition(
    pid: PID,
    profile: PID = AttributeDefProfile.pid,
): CompleteFDORecord {
    const record = DefaultFDORecord.create(pid)
        .set(TypeAttribute, "0.FDO/Profile")
        .set(DataAttribute, "self")
        .set(ProfileAttribute, profile)
    assertIsComplete(record)
    return record
}

describe("DefaultGraphResolver", () => {
    describe("resolveTransitiveClosure", () => {
        it("returns a graph containing the root record", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(rootRecord("record/root"))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("record/root")?.PID).toBe("record/root")
            expect(graph.get("profile/root")?.PID).toBe("profile/root")
        })

        it("throws when the root record cannot be resolved", async () => {
            const resolver = new DefaultGraphResolver(new InMemoryAdapter())

            await expect(
                resolver.resolveTransitiveClosure("record/missing"),
            ).rejects.toThrow(/could not be resolved/)
        })

        it("rejects a second resolution with the same instance", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(rootRecord("record/root"))
            const resolver = new DefaultGraphResolver(adapter)
            await resolver.resolveTransitiveClosure("record/root")

            await expect(
                resolver.resolveTransitiveClosure("record/root"),
            ).rejects.toThrow(/has been used before/)
        })

        it("resolves through the static helper", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(rootRecord("record/root"))

            const graph =
                await DefaultGraphResolver.resolveTransitiveClosure(
                    adapter,
                    "record/root",
                )

            expect(graph.get("record/root")).toBeDefined()
        })
    })

    describe("profiles", () => {
        it("fetches profiles declared as a single PID and as an array", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/a"))
                .add(profileDefinition("profile/b"))
                .add(rootRecord("record/root", ["profile/a", "profile/b"]))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("profile/a")).toBeDefined()
            expect(graph.get("profile/b")).toBeDefined()
        })

        it("collects string, array and combination profile attributes", async () => {
            const adapter = new InMemoryAdapter()
                .add(
                    profileDefinition("profile/root", [
                        "attr/a",
                        {
                            FDO_basic_attribute: "attr/b",
                            FDO_cardinality: "1..1",
                        },
                        { "0.FDO/BasicAttribute": "attr/c" },
                    ]),
                )
                .add(attributeDefinition("attr/a"))
                .add(
                    attributeDefinition("attr/b", AttributeDefUnionProfile.pid),
                )
                .add(attributeDefinition("attr/c"))
                .add(rootRecord("record/root"))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(resolver.profileAttributes).toEqual(
                new Set(["attr/a", "attr/b", "attr/c"]),
            )
            expect(graph.get("attr/a")).toBeDefined()
            expect(graph.get("attr/b")).toBeDefined()
            expect(graph.get("attr/c")).toBeDefined()
        })

        it("fetches parent profiles recursively including arrays", async () => {
            const adapter = new InMemoryAdapter()
                .add(
                    profileDefinition("profile/child", ["attr/child"], [
                        "profile/parent-a",
                        "profile/parent-b",
                    ]),
                )
                .add(
                    profileDefinition(
                        "profile/parent-a",
                        ["attr/parent-a"],
                        "profile/grandparent",
                    ),
                )
                .add(profileDefinition("profile/parent-b", ["attr/parent-b"]))
                .add(
                    profileDefinition("profile/grandparent", [
                        "attr/grandparent",
                    ]),
                )
                .add(attributeDefinition("attr/child"))
                .add(attributeDefinition("attr/parent-a"))
                .add(attributeDefinition("attr/parent-b"))
                .add(attributeDefinition("attr/grandparent"))
                .add(rootRecord("record/root", "profile/child"))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(resolver.profileAttributes).toEqual(
                new Set([
                    "attr/child",
                    "attr/parent-a",
                    "attr/parent-b",
                    "attr/grandparent",
                ]),
            )
            expect(graph.get("profile/grandparent")).toBeDefined()
        })

        it("handles circular profile inheritance", async () => {
            const adapter = new InMemoryAdapter()
                .add(
                    profileDefinition("profile/a", ["attr/a"], "profile/b"),
                )
                .add(
                    profileDefinition("profile/b", ["attr/b"], "profile/a"),
                )
                .add(attributeDefinition("attr/a"))
                .add(attributeDefinition("attr/b"))
                .add(rootRecord("record/root", "profile/a"))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("profile/a")).toBeDefined()
            expect(graph.get("profile/b")).toBeDefined()
            expect(resolver.profileAttributes).toEqual(
                new Set(["attr/a", "attr/b"]),
            )
        })

        it("throws when a declared profile cannot be resolved", async () => {
            const adapter = new InMemoryAdapter().add(
                rootRecord("record/root", "profile/missing"),
            )
            const resolver = new DefaultGraphResolver(adapter)

            await expect(
                resolver.resolveTransitiveClosure("record/root"),
            ).rejects.toThrow(
                /Unable to handle profile with PID profile\/missing/,
            )
        })

        it("throws when a parent profile cannot be resolved", async () => {
            const adapter = new InMemoryAdapter()
                .add(
                    profileDefinition(
                        "profile/child",
                        undefined,
                        "profile/missing",
                    ),
                )
                .add(rootRecord("record/root", "profile/child"))
            const resolver = new DefaultGraphResolver(adapter)

            await expect(
                resolver.resolveTransitiveClosure("record/root"),
            ).rejects.toThrow(
                /Unable to handle profile with PID profile\/missing/,
            )
        })
    })

    describe("attributes", () => {
        it("fetches attribute definitions present on the root record", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(attributeDefinition("attr/a"))
                .add(attributeDefinition("attr/b"))
                .add(
                    rootRecord("record/root")
                        .set("attr/a", "value")
                        .set("attr/b", ["value-1", "value-2"]),
                )
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("attr/a")).toBeDefined()
            expect(graph.get("attr/b")).toBeDefined()
            expect(adapter.requests).not.toContain(TypeAttribute.pid)
            expect(adapter.requests).not.toContain(ProfileAttribute.pid)
            expect(adapter.requests).not.toContain(DataAttribute.pid)
        })

        it("fetches profile attributes that are not present on the record", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root", ["attr/from-profile"]))
                .add(attributeDefinition("attr/from-profile"))
                .add(rootRecord("record/root"))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("attr/from-profile")).toBeDefined()
        })

        it("throws when an attribute definition cannot be resolved", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(rootRecord("record/root").set("attr/missing", "value"))
            const resolver = new DefaultGraphResolver(adapter)

            await expect(
                resolver.resolveTransitiveClosure("record/root"),
            ).rejects.toThrow(
                /Unable to handle attribute with PID attr\/missing/,
            )
        })

        it("follows records referenced by attribute definitions", async () => {
            const combinationDef = attributeDefinition(
                "attr/combination",
                AttributeDefCombProfile.pid,
            ).set(AllowedAttributeInCombinationAttribute.pid, [
                "record/plain",
                { FDO_basic_attribute: "attr/nested", FDO_cardinality: "0..1" },
                { "0.FDO/BasicAttribute": "attr/nested-by-pid" },
            ])
            const nestedDef = attributeDefinition(
                "attr/nested",
                AttributeDefUnionProfile.pid,
            ).set(AllowedAttributeInUnionAttribute, ["attr/deep"])
            const unionDef = attributeDefinition(
                "attr/union",
                AttributeDefUnionProfile.pid,
            ).set(AllowedAttributeInUnionAttribute.pid, [
                "attr/union-plain",
                { FDO_basic_attribute: "attr/union-refined" },
            ])
            const attrRefDef = attributeDefinition(
                "attr/attr-ref",
                AttributeDefAttrRefProfile.pid,
            ).set(AllowedAttributeInAttrRefAttribute, "attr/attr-ref-target")
            const profileRefDef = attributeDefinition(
                "attr/profile-ref",
                AttributeDefProfileRefProfile.pid,
            ).set(AllowedProfileInProfileRefAttribute, [
                "profile/target",
                "record/plain-2",
            ])
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(combinationDef)
                .add(nestedDef)
                .add(unionDef)
                .add(attrRefDef)
                .add(profileRefDef)
                .add(attributeDefinition("attr/nested-by-pid"))
                .add(attributeDefinition("attr/deep"))
                .add(attributeDefinition("attr/union-refined"))
                .add(attributeDefinition("attr/attr-ref-target"))
                .add(
                    profileDefinition("profile/target", [
                        "attr/from-target-profile",
                    ]),
                )
                .add(attributeDefinition("attr/from-target-profile"))
                .add(plainRecord("record/plain"))
                .add(plainRecord("attr/union-plain"))
                .add(plainRecord("record/plain-2"))
                .add(
                    rootRecord("record/root")
                        .set("attr/combination", "record/plain")
                        .set("attr/union", "value")
                        .set("attr/attr-ref", "value")
                        .set("attr/profile-ref", "value"),
                )
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            for (const pid of [
                "record/plain",
                "attr/nested",
                "attr/nested-by-pid",
                "attr/deep",
                "attr/union-plain",
                "attr/union-refined",
                "attr/attr-ref-target",
                "profile/target",
                "attr/from-target-profile",
                "record/plain-2",
            ]) {
                expect(graph.get(pid), pid).toBeDefined()
            }
        })

        it("throws when a referenced record cannot be resolved", async () => {
            const combinationDef = attributeDefinition(
                "attr/combination",
                AttributeDefCombProfile.pid,
            ).set(
                AllowedAttributeInCombinationAttribute,
                "attr/missing-record",
            )
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(combinationDef)
                .add(
                    rootRecord("record/root").set("attr/combination", "value"),
                )
            const resolver = new DefaultGraphResolver(adapter)

            await expect(
                resolver.resolveTransitiveClosure("record/root"),
            ).rejects.toThrow(
                /Unable to handle record with PID attr\/missing-record/,
            )
        })

        it("handles circular attribute references", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(
                    attributeDefinition("attr/a", AttributeDefUnionProfile.pid)
                        .set(AllowedAttributeInUnionAttribute, "attr/b"),
                )
                .add(
                    attributeDefinition(
                        "attr/b",
                        AttributeDefAttrRefProfile.pid,
                    ).set(AllowedAttributeInAttrRefAttribute, "attr/a"),
                )
                .add(rootRecord("record/root").set("attr/a", "value"))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("attr/a")).toBeDefined()
            expect(graph.get("attr/b")).toBeDefined()
        })

        it("does not follow attributes of plain referenced records", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(
                    attributeDefinition(
                        "attr/ref",
                        AttributeDefProfileRefProfile.pid,
                    ).set(AllowedProfileInProfileRefAttribute, "record/plain"),
                )
                .add(
                    plainRecord("record/plain").set(
                        "attr/undeclared",
                        "value",
                    ),
                )
                .add(rootRecord("record/root").set("attr/ref", "value"))
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("record/plain")).toBeDefined()
            expect(graph.get("attr/undeclared")).toBeUndefined()
        })
    })

    describe("values", () => {
        it("fetches PIDs from scalar and array attribute values", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(attributeDefinition("attr/scalar"))
                .add(attributeDefinition("attr/list"))
                .add(plainRecord("record/a"))
                .add(plainRecord("record/b"))
                .add(plainRecord("record/c"))
                .add(
                    rootRecord("record/root")
                        .set("attr/scalar", "record/a")
                        .set("attr/list", ["record/b", "record/c"]),
                )
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("record/a")).toBeDefined()
            expect(graph.get("record/b")).toBeDefined()
            expect(graph.get("record/c")).toBeDefined()
        })

        it("fetches PIDs from attribute combination values", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(attributeDefinition("attr/combination"))
                .add(plainRecord("record/first"))
                .add(plainRecord("record/second"))
                .add(plainRecord("record/third"))
                .add(plainRecord("record/nested"))
                .add(
                    rootRecord("record/root").set("attr/combination", {
                        first: "record/first",
                        second: ["record/second", "record/third"],
                        nested: { inner: "record/nested" },
                        count: 1,
                        flag: true,
                    }),
                )
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("record/first")).toBeDefined()
            expect(graph.get("record/second")).toBeDefined()
            expect(graph.get("record/third")).toBeDefined()
            expect(graph.get("record/nested")).toBeDefined()
        })

        it("ignores value strings that are not resolvable PIDs", async () => {
            const adapter = new InMemoryAdapter()
                .add(profileDefinition("profile/root"))
                .add(attributeDefinition("attr/name"))
                .add(attributeDefinition("attr/tags"))
                .add(
                    rootRecord("record/root")
                        .set("attr/name", "Alice")
                        .set("attr/tags", ["Bob", "Carol"]),
                )
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("Alice")).toBeUndefined()
            expect(graph.get("Bob")).toBeUndefined()
            expect(graph.get("Carol")).toBeUndefined()
            expect(adapter.requests).toContain("Alice")
        })

        it("handles profile and attribute definitions referenced from values", async () => {
            const nestedDef = attributeDefinition(
                "attr/nested-definition",
                AttributeDefUnionProfile.pid,
            ).set(AllowedAttributeInUnionAttribute, "attr/deep-definition")
            const adapter = new InMemoryAdapter()
                .add(
                    profileDefinition("profile/root", [
                        "attr/profile-link",
                        "attr/attribute-link",
                    ]),
                )
                .add(profileDefinition("profile/extra", ["attr/extra"]))
                .add(attributeDefinition("attr/profile-link"))
                .add(attributeDefinition("attr/attribute-link"))
                .add(attributeDefinition("attr/extra"))
                .add(nestedDef)
                .add(attributeDefinition("attr/deep-definition"))
                .add(
                    rootRecord("record/root")
                        .set("attr/profile-link", "profile/extra")
                        .set("attr/attribute-link", "attr/nested-definition"),
                )
            const resolver = new DefaultGraphResolver(adapter)

            const graph = await resolver.resolveTransitiveClosure("record/root")

            expect(graph.get("profile/extra")).toBeDefined()
            expect(graph.get("attr/extra")).toBeDefined()
            expect(graph.get("attr/nested-definition")).toBeDefined()
            expect(graph.get("attr/deep-definition")).toBeDefined()
        })
    })
})
