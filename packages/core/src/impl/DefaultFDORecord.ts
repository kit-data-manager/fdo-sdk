import type {
    AttributeDef,
    AttributeType,
    AttrTypeWithCardinality,
    CardinalityType,
    CompleteFDORecord,
    DefaultAttributeDef,
    DefaultProfileDef,
    FDORecord,
    IdentifiableFDORecord,
} from "../interfaces/index.js"
import {
    type ExtractMandatoryAttrNames,
    type Has,
    type LocalID,
    type PID,
    type ProfileAttrObject,
    type ReferenceDeclaration,
    type ReferenceMarker,
    type RestrictToProfileAttributes,
    type ToString,
    type WithMarkers,
} from "../types.js"
import { type isComplete, toArray } from "../utils.js"
import { isKeep, isReference, isSkip } from "./markers.js"
import {
    DataAttribute,
    ProfileAttribute,
    TypeAttribute,
} from "../type-system/index.js"

/**
 * Base implementation of the {@link FDORecord} interface. Can hold a PID to be
 * a {@link CompleteFDORecord} (use {@link isComplete} to check).
 *
 * Consider using {@link DefaultLocalFDORecord} if you are creating FDOs
 */
export class DefaultFDORecord<
    EnsuredAttributes extends string = never,
> implements FDORecord<EnsuredAttributes> {
    declare readonly "~attributes": { [K in EnsuredAttributes]: true }

    readonly PID: PID | undefined

    protected attributes: Map<
        PID,
        AttrTypeWithCardinality<DefaultAttributeDef>
    > = new Map()
    protected references: ReferenceDeclaration[] = []

    protected constructor(pid?: PID) {
        this.PID = pid
    }

    static create(): DefaultFDORecord
    static create(pid: PID): DefaultFDORecord & { PID: PID }
    static create(pid?: PID) {
        return new DefaultFDORecord(pid)
    }

    addRecord(record: FDORecord): this {
        const recordMap = record.asMap()
        this.addMap(recordMap)
        return this
    }

    protected addMap(
        map: Map<PID, AttrTypeWithCardinality<DefaultAttributeDef>>,
    ) {
        for (const [key, value] of map) {
            if (this.attributes.has(key)) {
                const currentValue = this.attributes.get(key)!
                const newValue = toArray(currentValue)
                newValue.push(...toArray(value))
                this.attributes.set(key, newValue)
            } else {
                this.attributes.set(key, value)
            }
        }
    }

    protected addAttributeByPIDOrDef(
        attribute: PID | DefaultAttributeDef,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this {
        this.addMap(new Map([[this.getPIDFromAttributOrPID(attribute), value]]))
        return this
    }

    add(
        attribute: PID,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this
    add<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value: AttrTypeWithCardinality<Attr>,
    ): this & Has<Attr["name"]>
    add(
        attribute: PID | DefaultAttributeDef,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ) {
        this.addAttributeByPIDOrDef(attribute, value)
        return this
    }

    addData(
        attribute: PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this & Has<typeof DataAttribute.name>
    addData<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value?: AttrTypeWithCardinality<Attr>,
    ): this & Has<typeof DataAttribute.name> & Has<Attr["name"]>
    addData(
        attribute: DefaultAttributeDef | PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ) {
        if (!value) {
            if (!this.attributes.has(this.getPIDFromAttributOrPID(attribute))) {
                throw new Error(
                    `Cannot declare ${typeof attribute === "string" ? "attribute" : attribute.name} (${this.getPIDFromAttributOrPID(attribute)}) as data attribute because it is not present on this record ${this.getDebugIdentifier()}`,
                )
            }
        } else {
            if (typeof attribute === "string") {
                this.addAttributeByPIDOrDef(attribute, value)
            } else {
                this.addAttributeByPIDOrDef(attribute, value)
            }
        }

        this.addAttributeByPIDOrDef(
            DataAttribute,
            this.getPIDFromAttributOrPID(attribute),
        )

        return this as this & Has<typeof DataAttribute.name>
    }

    addType(
        attribute: PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this & Has<typeof TypeAttribute.name>
    addType<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value?: AttrTypeWithCardinality<Attr>,
    ): this & Has<typeof TypeAttribute.name> & Has<Attr["name"]>
    addType<Attr extends DefaultAttributeDef>(
        attribute: Attr | PID,
        value?: AttrTypeWithCardinality<Attr>,
    ) {
        if (value === undefined) {
            if (!this.attributes.has(this.getPIDFromAttributOrPID(attribute))) {
                throw new Error(
                    `Cannot declare ${typeof attribute === "string" ? "attribute" : attribute.name} (${this.getPIDFromAttributOrPID(attribute)}) as type attribute because it is not present on this record ${this.getDebugIdentifier()}`,
                )
            }
        } else {
            this.addAttributeByPIDOrDef(attribute, value)
        }

        this.addAttributeByPIDOrDef(
            TypeAttribute,
            this.getPIDFromAttributOrPID(attribute),
        )

        return this as this & Has<typeof TypeAttribute.name>
    }

    addProfile<
        UsedProfile extends DefaultProfileDef,
        DefinedAttributes extends WithMarkers<ProfileAttrObject<UsedProfile>>,
    >(
        profile: UsedProfile,
        attributes: RestrictToProfileAttributes<
            DefinedAttributes,
            ProfileAttrObject<UsedProfile>
        >,
    ): this &
        Has<ToString<keyof DefinedAttributes> | typeof ProfileAttribute.name> {
        this.addAttributeByPIDOrDef(ProfileAttribute, profile.pid)

        const mapped = new Map<
            PID,
            AttrTypeWithCardinality<DefaultAttributeDef>
        >()
        for (const [attributeName, value] of Object.entries(attributes)) {
            if (value === undefined) continue

            const attribute = profile.attributes.find(
                (attr) => attr.name === attributeName,
            )

            if (!attribute) {
                throw new Error(
                    `Unable to find definition of attribute with name ${attributeName} in profile ${profile.name} (PID: ${profile.pid})`,
                )
            }

            if (isKeep(value)) {
                const existingValue = this.get(attribute)
                if (existingValue === undefined) {
                    throw new Error(
                        `Cannot add profile ${profile.name} ${profile.pid} because attribute ${attributeName} (PID: ${attribute.pid}) was specified as "keep", but is not present in this record ${this.getDebugIdentifier()}`,
                    )
                }
            } else if (isSkip(value)) {
                // continue
            } else if (isReference(value)) {
                this.addReferenceDirect(attribute.pid, value.ref)
            } else if (Array.isArray(value)) {
                const references: ReferenceMarker[] = []
                const primitives: AttributeType[] = []
                for (const element of value) {
                    if (element === undefined) continue
                    if (isReference(element)) {
                        references.push(element)
                    } else {
                        primitives.push(element)
                    }
                }

                for (const reference of references) {
                    this.addReferenceDirect(attribute.pid, reference.ref)
                }

                if (primitives.length > 0) {
                    if (primitives.length === 1) {
                        mapped.set(
                            attribute.pid,
                            primitives.find(() => true)!,
                        )
                    } else {
                        mapped.set(attribute.pid, primitives)
                    }
                }
            } else {
                mapped.set(attribute.pid, value)
            }
        }
        this.addMap(mapped)
        return this as this &
            Has<
                ToString<keyof DefinedAttributes> | typeof ProfileAttribute.name
            >
    }

    protected addReferenceDirect(
        fromAttribute: PID,
        reference:
            | Omit<ReferenceDeclaration & { direction: "uni" }, "fromAttribute">
            | Omit<
                  ReferenceDeclaration & { direction: "bidi" },
                  "fromAttribute"
              >,
    ): void {
        this.references.push({ ...reference, fromAttribute })
        this.add(fromAttribute, reference.toRecord)
    }

    addReference(
        fromAttribute: PID,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this
    addReference<A extends DefaultAttributeDef>(
        fromAttribute: A,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this & Has<A["name"]>
    addReference(
        fromAttribute: PID | AttributeDef<string, string, CardinalityType>,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this {
        const target =
            typeof toRecord === "object"
                ? (toRecord.PID ??
                  ("localID" in toRecord ? toRecord.localID : undefined))
                : toRecord

        if (target === undefined)
            throw new Error(
                `Cannot add reference to target because target has no PID and no LocalID ${this.getDebugIdentifier()}`,
            )

        this.references.push({
            direction: "uni",
            fromAttribute: this.getPIDFromAttributOrPID(fromAttribute),
            toRecord: target,
        })
        this.addAttributeByPIDOrDef(fromAttribute, target)
        return this
    }

    addReferenceBidi(
        fromAttribute: PID,
        inverseAttribute: PID | AttributeDef<string, string, CardinalityType>,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this
    addReferenceBidi<A extends DefaultAttributeDef>(
        fromAttribute: A,
        inverseAttribute: PID | AttributeDef<string, string, CardinalityType>,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this & Has<A["name"]>
    addReferenceBidi(
        fromAttribute: PID | AttributeDef<string, string, CardinalityType>,
        inverseAttribute: PID | AttributeDef<string, string, CardinalityType>,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this {
        const target =
            typeof toRecord === "object"
                ? (toRecord.PID ??
                  ("localID" in toRecord ? toRecord.localID : undefined))
                : toRecord

        if (target === undefined)
            throw new Error(
                `Cannot add reference to target because target has no PID and no LocalID ${this.getDebugIdentifier()}`,
            )

        this.references.push({
            direction: "bidi",
            fromAttribute: this.getPIDFromAttributOrPID(fromAttribute),
            inverseAttribute: this.getPIDFromAttributOrPID(inverseAttribute),
            toRecord: target,
        })
        this.addAttributeByPIDOrDef(fromAttribute, target)
        return this
    }

    get(
        attribute: PID,
    ): AttrTypeWithCardinality<DefaultAttributeDef> | undefined
    get<A extends DefaultAttributeDef>(
        this: Has<A["name"]>,
        attribute: A,
    ): AttrTypeWithCardinality<A>
    get<A extends DefaultAttributeDef>(
        attribute: A,
    ): AttrTypeWithCardinality<A> | undefined
    get(
        attribute: PID | DefaultAttributeDef,
    ): AttrTypeWithCardinality<DefaultAttributeDef> | undefined {
        return structuredClone(
            this.attributes.get(this.getPIDFromAttributOrPID(attribute)),
        )
    }

    asMap(): Map<PID, AttrTypeWithCardinality<DefaultAttributeDef>> {
        return structuredClone(this.attributes)
    }

    getType(
        this: Has<typeof TypeAttribute.name>,
    ): AttrTypeWithCardinality<typeof TypeAttribute>
    getType(): AttrTypeWithCardinality<typeof TypeAttribute> | undefined
    getType(): AttrTypeWithCardinality<typeof TypeAttribute> | undefined {
        return this.get(TypeAttribute)!
    }

    getData(
        this: Has<typeof DataAttribute.name>,
    ): AttrTypeWithCardinality<typeof DataAttribute>
    getData(): AttrTypeWithCardinality<typeof DataAttribute> | undefined
    getData(): AttrTypeWithCardinality<typeof DataAttribute> | undefined {
        return this.get(DataAttribute)!
    }

    getProfile(
        this: Has<typeof ProfileAttribute.name>,
    ): AttrTypeWithCardinality<typeof ProfileAttribute>
    getProfile(): AttrTypeWithCardinality<typeof ProfileAttribute> | undefined
    getProfile(): AttrTypeWithCardinality<typeof ProfileAttribute> | undefined {
        return this.get(ProfileAttribute)!
    }

    getReferences(): ReferenceDeclaration[] {
        return structuredClone(this.references)
    }

    has(attribute: PID): boolean
    has<A extends DefaultAttributeDef>(
        attribute: A,
    ): this is this &
        Has<A extends AttributeDef<infer Name, any, any> ? Name : never>
    has(attribute: PID | DefaultAttributeDef): boolean {
        return this.attributes.has(this.getPIDFromAttributOrPID(attribute))
    }

    hasProfile(profile: PID): boolean
    hasProfile<P extends DefaultProfileDef>(
        profile: P,
    ): this is this & Has<ExtractMandatoryAttrNames<P>>
    hasProfile(profile: PID | DefaultProfileDef): boolean {
        const profiles = this.get(ProfileAttribute)
        if (profiles === undefined) {
            return false
        } else {
            const match = toArray(profiles).find(
                (p) =>
                    p === (typeof profile === "string" ? profile : profile.pid),
            )
            return match !== undefined
        }
    }

    set(
        attribute: PID,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this
    set<A extends DefaultAttributeDef>(
        attribute: A,
        value: AttrTypeWithCardinality<A>,
    ): this & Has<A["name"]>
    set(
        attribute: PID | DefaultAttributeDef,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ) {
        this.attributes.set(this.getPIDFromAttributOrPID(attribute), value)
        this.removeReferencesFrom(this.getPIDFromAttributOrPID(attribute))
        return this
    }

    protected getPIDFromAttributOrPID(
        attributeOrPID: PID | DefaultAttributeDef,
    ) {
        return typeof attributeOrPID === "string"
            ? attributeOrPID
            : attributeOrPID.pid
    }

    protected removeReferencesFrom(from: PID) {
        this.references = this.references.filter(
            (ref) => ref.fromAttribute !== from,
        )
    }

    remove(attribute: PID | DefaultAttributeDef) {
        const pid = this.getPIDFromAttributOrPID(attribute)
        if (
            pid === TypeAttribute.pid ||
            pid === DataAttribute.pid ||
            pid === ProfileAttribute.pid
        ) {
            throw new Error(
                `Cannot remove mandatory attributes FDO_Profile, FDO_Type and FDO_Data ${this.getDebugIdentifier()}`,
            )
        }
        this.attributes.delete(pid)
        this.removeReferencesFrom(pid)
        return this as DefaultFDORecord
    }

    protected getDebugIdentifier() {
        return `(on PID: ${this.PID})`
    }

    toJSON(
        withIdentifiers = false,
    ): Record<string, AttrTypeWithCardinality<DefaultAttributeDef>> {
        return {
            ...(this.PID && withIdentifiers ? { PID: this.PID } : {}),
            ...Object.fromEntries(this.attributes),
        }
    }

    toString(): string {
        return JSON.stringify(
            {
                PID: this.PID,
                attributes: Object.fromEntries(this.attributes),
                references: this.references,
            },
            null,
            2,
        )
    }
}
