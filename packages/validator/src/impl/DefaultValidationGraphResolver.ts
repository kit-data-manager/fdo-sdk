import type {
    CompleteFDORecord,
    PID,
    ResolveAdapter,
} from "@fdo-sdk/primitives"
import {
    AllowedAttributeInAttrRefAttribute,
    AllowedAttributeInCombinationAttribute,
    AllowedAttributeInUnionAttribute,
    AllowedProfileInProfileRefAttribute,
    AttributeAttribute,
    AttributeDefAttrRefProfile,
    AttributeDefCombProfile,
    AttributeDefProfile,
    AttributeDefProfileRefProfile,
    AttributeDefSyntaxProfile,
    AttributeDefUnionProfile,
    DataAttribute,
    ExtendsAttribute,
    ProfileAttribute,
    ProfileDefProfile,
    PublishedFDOGraph,
    toArray,
    TypeAttribute,
} from "@fdo-sdk/primitives"
import type { ValidationGraphResolver } from "../interfaces/index.js"

/**
 * Attributes that the root profile requires on every FDO record. They are
 * structural, so they are not fetched as attribute-definition candidates when
 * the root record of a validation graph is scanned.
 */
const ROOT_ATTRIBUTE_PIDS: ReadonlySet<PID> = new Set([
    TypeAttribute.pid,
    ProfileAttribute.pid,
    DataAttribute.pid,
])

/**
 * Profiles that identify a record as an attribute definition. Attribute
 * definitions are FDO records that conform to 0.FDO/AttributeDef or one of
 * its five definition sub-profiles.
 */
const ATTRIBUTE_DEF_PROFILE_PIDS: ReadonlySet<PID> = new Set([
    AttributeDefProfile.pid,
    AttributeDefSyntaxProfile.pid,
    AttributeDefUnionProfile.pid,
    AttributeDefCombProfile.pid,
    AttributeDefAttrRefProfile.pid,
    AttributeDefProfileRefProfile.pid,
])

/**
 * Design Decisions:
 * - If attribute cardinality is refined, we just accept the topmost refinement and dont check for conflicts
 */

export class DefaultValidationGraphResolver implements ValidationGraphResolver {
    graph = new PublishedFDOGraph()
    profileAttributes = new Set<PID>()

    constructor(private resolver: ResolveAdapter) {}

    static resolveValidationGraph(
        resolver: ResolveAdapter,
        pid: PID,
    ): Promise<PublishedFDOGraph> {
        const graphResolver = new DefaultValidationGraphResolver(resolver)
        return graphResolver.resolveValidationGraph(pid)
    }

    #used = false
    async resolveValidationGraph(pid: PID): Promise<PublishedFDOGraph> {
        if (this.#used)
            throw new Error(
                "This ValidationGraphResolver has been used before, construct a new one",
            )
        this.#used = true

        const unvalidatedRecord = await this.fetchRecord(pid)
        if (!unvalidatedRecord)
            throw new Error(
                `The target record could not be resolved (PID: ${pid})`,
            )

        await this.fetchAttributesAndProfiles(unvalidatedRecord)
        return this.graph
    }

    protected async fetchRecord(
        pid: PID,
    ): Promise<CompleteFDORecord | undefined> {
        const recordInGraph = this.graph.get(pid)
        if (recordInGraph) return recordInGraph
        else {
            const record = await this.resolver.resolveRecord(pid)
            if (!record) return undefined
            this.graph.addRecord(record)
            return record
        }
    }

    protected async fetchAttributesAndProfiles(
        rootRecord: CompleteFDORecord,
    ): Promise<void> {
        const profiles = rootRecord.get(ProfileAttribute)
        const presentAttributes = new Set(
            Array.from(rootRecord.asMap().entries())
                .map((entry) => entry[0])
                .filter((pid) => !ROOT_ATTRIBUTE_PIDS.has(pid)),
        )

        if (profiles) {
            for (const profile of toArray(profiles)) {
                await this.fetchRecord(profile)
                await this.handleProfile(profile)
            }
        }

        const allAttributes = presentAttributes.union(this.profileAttributes)

        for (const attributePID of allAttributes.values()) {
            await this.fetchRecord(attributePID)
            await this.handleAttribute(attributePID)
        }
    }

    #fetchedProfiles = new Set<string>()
    protected async handleProfile(profilePID: PID) {
        if (this.#fetchedProfiles.has(profilePID)) return
        this.#fetchedProfiles.add(profilePID)

        const profile = this.graph.get(profilePID)
        if (!profile)
            throw new Error(
                `Unable to handle profile with PID ${profilePID} because it is not known in the local graph`,
            )

        this.addProfileAttributes(profile)
        await this.fetchParentProfiles(profile)
    }

    protected addProfileAttributes(profile: CompleteFDORecord) {
        const attributes = profile.get(AttributeAttribute)
        if (attributes === undefined) return
        for (const attribute of toArray(attributes)) {
            if (typeof attribute === "string") {
                if (this.profileAttributes.has(attribute)) {
                    continue
                }
                this.profileAttributes.add(attribute)
            } else {
                if (this.profileAttributes.has(attribute.FDO_basic_attribute)) {
                    continue
                }
                this.profileAttributes.add(attribute.FDO_basic_attribute)
            }
        }
    }

    protected async fetchParentProfiles(profile: CompleteFDORecord) {
        const parents = profile.get(ExtendsAttribute)
        if (parents === undefined) return

        for (const profile of toArray(parents)) {
            await this.fetchRecord(profile)
            await this.handleProfile(profile)
        }
    }

    #fetchedAttributes = new Set<string>()
    protected async handleAttribute(attributePID: PID) {
        if (this.#fetchedAttributes.has(attributePID)) return
        this.#fetchedAttributes.add(attributePID)

        const attribute = this.graph.get(attributePID)
        if (!attribute)
            throw new Error(
                `Unable to handle attribute with PID ${attributePID} because it is not known in the local graph`,
            )

        // Do not check extends or something like that. We are not in a validator. Only fetch the other records that
        // this attribute references in properties like AllowedAttributesInCombination and
        // AllowedProfileInProfileRef (all possible situations)
        // Do it directly like this: record.get(AllowedAttributesInCombination) and do not check profile conformance
        const referencedRecords = new Set<PID>()

        const allowedInCombination = attribute.get(
            AllowedAttributeInCombinationAttribute,
        )
        if (allowedInCombination !== undefined) {
            for (const entry of toArray(allowedInCombination)) {
                if (typeof entry === "string") {
                    referencedRecords.add(entry)
                } else {
                    referencedRecords.add(entry.FDO_basic_attribute)
                }
            }
        }

        this.collectReferencedRecords(
            attribute.get(AllowedAttributeInUnionAttribute),
            referencedRecords,
        )
        this.collectReferencedRecords(
            attribute.get(AllowedAttributeInAttrRefAttribute),
            referencedRecords,
        )
        this.collectReferencedRecords(
            attribute.get(AllowedProfileInProfileRefAttribute),
            referencedRecords,
        )

        for (const referencedPID of referencedRecords) {
            await this.handleReferencedRecord(referencedPID)
        }
    }

    #fetchedRecords = new Set<string>()
    protected async handleReferencedRecord(recordPID: PID) {
        if (this.#fetchedRecords.has(recordPID)) return
        this.#fetchedRecords.add(recordPID)

        const record = await this.fetchRecord(recordPID)
        if (!record)
            throw new Error(
                `Unable to handle record with PID ${recordPID} because it is not known in the local graph`,
            )

        if (record.hasProfile(ProfileDefProfile)) {
            await this.handleProfile(recordPID)
            return
        }
        if (this.isAttributeDefinition(record)) {
            await this.handleAttribute(recordPID)
        }
        // otherwise the record only has to conform to the profile that
        // referenced it: it is fetched into the graph but not handled further
    }

    protected isAttributeDefinition(record: CompleteFDORecord): boolean {
        const profiles = record.get(ProfileAttribute)
        if (profiles === undefined) return false
        return toArray(profiles).some((pid) =>
            ATTRIBUTE_DEF_PROFILE_PIDS.has(pid),
        )
    }

    protected collectReferencedRecords(
        value: string | string[] | undefined,
        target: Set<PID>,
    ): void {
        if (value === undefined) return
        for (const recordPID of toArray(value)) {
            target.add(recordPID)
        }
    }
}
