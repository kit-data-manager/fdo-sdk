import {
    assertIsComplete,
    Attribute,
    DataAttribute,
    DefaultFDORecord,
    DefaultRecordConverter,
    type AnyAttributeDef,
    type CompleteFDORecord,
    type DefaultProfileDef,
    type PID,
    Profile,
    ProfileAttribute,
    ProfileDefProfile,
    type ResolveAdapter,
    TypeAttribute,
} from "@fdo-sdk/core"

const converter = new DefaultRecordConverter()

export const leafAttribute = Attribute.makeSyntax({
    pid: "21.11155/leaf",
    name: "leaf",
    cardinality: "0..1",
    primitiveDataType: "string",
})

export const comboAttribute = Attribute.makeCombination({
    pid: "21.11155/combo",
    name: "combo",
    cardinality: "0..1",
    allowedAttributesInCombination: [leafAttribute],
})

export const testProfile = Profile.make({
    pid: "21.11155/profile",
    name: "Test Profile",
    attributes: [leafAttribute, comboAttribute],
})

export function placeholderRecord(pid: PID): CompleteFDORecord {
    const record = DefaultFDORecord.create(pid)
        .set(TypeAttribute, "0.FDO/Record")
        .set(DataAttribute, "self")
        .set(ProfileAttribute, "0.FDO/Record")
    assertIsComplete(record)
    return record
}

export function attributeRecords(
    ...attributes: AnyAttributeDef[]
): CompleteFDORecord[] {
    return attributes.map((attribute) => converter.attributeToRecord(attribute))
}

export function profileRecords(
    ...profiles: DefaultProfileDef[]
): CompleteFDORecord[] {
    return profiles.map((profile) => converter.profileToRecord(profile))
}

export class FakeAdapter implements ResolveAdapter {
    readonly records = new Map<PID, CompleteFDORecord>()
    readonly requests: PID[] = []

    add(...records: CompleteFDORecord[]): this {
        for (const record of records) {
            this.records.set(record.PID, record)
        }
        return this
    }

    resolveRecord(recordPID: PID): Promise<CompleteFDORecord | undefined> {
        this.requests.push(recordPID)
        return Promise.resolve(this.records.get(recordPID))
    }
}

export function isolatedAdapter(...records: CompleteFDORecord[]): FakeAdapter {
    return new FakeAdapter().add(...records)
}

export function definitionAdapter(
    ...records: CompleteFDORecord[]
): FakeAdapter {
    const adapter = new FakeAdapter().add(...records)
    adapter.add(placeholderRecord(ProfileDefProfile.pid))
    for (const record of records) {
        for (const pid of record.asMap().keys()) {
            if (!adapter.records.has(pid)) {
                adapter.add(placeholderRecord(pid))
            }
        }
        const profile = record.get(ProfileAttribute)
        const profiles =
            typeof profile === "string"
                ? [profile]
                : Array.isArray(profile)
                  ? profile
                  : []
        for (const profilePID of profiles) {
            if (!adapter.records.has(profilePID)) {
                adapter.add(placeholderRecord(profilePID))
            }
        }
    }
    return adapter
}
