import {
    type CompleteFDORecord,
    type ResolveAdapter,
} from "../interfaces/index.js"
import { type PID } from "../types.js"
import { PublishedFDOGraph } from "./PublishedFDOGraph.js"
import { toArray } from "../utils.js"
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
    BasicAttribute,
    DataAttribute,
    ExtendsAttribute,
    ProfileAttribute,
    ProfileDefProfile,
    TypeAttribute,
} from "../type-system/index.js"
import type { GraphResolver } from "../interfaces/index.js"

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

export class DefaultGraphResolver implements GraphResolver {
    graph = new PublishedFDOGraph()
    profileAttributes = new Set<PID>()

    constructor(private resolver: ResolveAdapter) {}

    static resolveTransitiveClosure(
        resolver: ResolveAdapter,
        pid: PID,
    ): Promise<PublishedFDOGraph> {
        const graphResolver = new DefaultGraphResolver(resolver)
        return graphResolver.resolveTransitiveClosure(pid)
    }

    #used = false
    async resolveTransitiveClosure(pid: PID): Promise<PublishedFDOGraph> {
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

        const valuePIDs = new Set<PID>()
        for (const value of rootRecord.asMap().values()) {
            this.collectPIDsInValue(value, valuePIDs)
        }
        for (const valuePID of valuePIDs) {
            const record = await this.fetchRecord(valuePID)
            if (record) {
                await this.handleReferencedRecord(valuePID)
            }
        }

        const handledAttributes = new Set<PID>()
        let pendingAttributes = new Set(
            presentAttributes.union(this.profileAttributes),
        )
        while (pendingAttributes.size > 0) {
            for (const attributePID of pendingAttributes) {
                handledAttributes.add(attributePID)
                await this.fetchRecord(attributePID)
                await this.handleAttribute(attributePID)
            }
            pendingAttributes = new Set(
                [...this.profileAttributes].filter(
                    (attributePID) => !handledAttributes.has(attributePID),
                ),
            )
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
        const attributePIDs = new Set<PID>()
        this.collectAttributePIDs(attributes, attributePIDs)
        for (const attributePID of attributePIDs) {
            this.profileAttributes.add(attributePID)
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

        this.collectReferencedRecords(
            attribute.get(AllowedAttributeInCombinationAttribute),
            referencedRecords,
        )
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
        value: unknown,
        target: Set<PID>,
    ): void {
        if (value === undefined) return
        this.collectAttributePIDs(value, target)
    }

    protected collectAttributePIDs(value: unknown, target: Set<PID>): void {
        if (typeof value === "string") {
            target.add(value)
            return
        }
        if (Array.isArray(value)) {
            for (const entry of value) {
                this.collectAttributePIDs(entry, target)
            }
            return
        }
        if (value !== null && typeof value === "object") {
            for (const [key, entry] of Object.entries(value)) {
                if (key === BasicAttribute.name || key === BasicAttribute.pid) {
                    this.collectAttributePIDs(entry, target)
                }
            }
        }
    }

    protected collectPIDsInValue(value: unknown, target: Set<PID>): void {
        if (typeof value === "string") {
            target.add(value)
            return
        }
        if (Array.isArray(value)) {
            for (const entry of value) {
                this.collectPIDsInValue(entry, target)
            }
            return
        }
        if (value !== null && typeof value === "object") {
            for (const entry of Object.values(value)) {
                this.collectPIDsInValue(entry, target)
            }
        }
    }
}
