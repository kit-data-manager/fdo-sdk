import type {
    FDORecord,
    IdentifiableFDORecord,
    CompleteFDORecord,
} from "../interfaces/index.js"
import {
    type LocalID,
    type PID,
    type ReferenceDeclaration,
    type WithMarkers,
} from "../types.js"
import { isComplete, toArray } from "../utils.js"
import { isKeep, isReference, isSkip } from "./markers.js"
import type {
    AttributeAnyType,
    AttributeDef,
    AttrsToObj,
    AttrTypeWithCardinality,
    CardinalityType,
    DefaultAttributeDef,
    Simplify,
} from "../interfaces/index.js"
import type { ProfileDef } from "../interfaces/ProfileDef.js"
import {
    DataAttribute,
    ProfileAttribute,
    TypeAttribute,
} from "../type-system/attributes.js"

/**
 * Base implementation of the {@link FDORecord} interface. Can hold a PID to be
 * a {@link CompleteFDORecord} (use {@link isComplete} to check).
 *
 * Consider using {@link DefaultLocalFDORecord} if you are creating FDOs
 */
export class DefaultFDORecord implements FDORecord {
    readonly PID: PID | undefined

    protected attributes: Map<
        PID,
        AttrTypeWithCardinality<DefaultAttributeDef>
    > = new Map()
    protected references: ReferenceDeclaration[] = []

    constructor(pid?: PID) {
        this.PID = pid
    }

    addRecord(record: FDORecord): void {
        const recordMap = record.getAll()
        this.addMap(recordMap)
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

    addAttribute<Attr extends DefaultAttributeDef>(
        attribute: Attr | PID,
        value: Attr extends DefaultAttributeDef
            ? AttrTypeWithCardinality<Attr>
            : AttrTypeWithCardinality<DefaultAttributeDef>,
    ): void {
        this.addMap(new Map([[this.getPIDFromAttributOrPID(attribute), value]]))
    }

    addData(
        attribute: PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): void
    addData<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value?: AttrTypeWithCardinality<Attr>,
    ): void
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
                this.addAttribute(attribute, value)
            } else {
                this.addAttribute(attribute, value)
            }
        }

        this.addAttribute(
            DataAttribute,
            this.getPIDFromAttributOrPID(attribute),
        )
    }

    addType(
        attribute: PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): void
    addType<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value?: AttrTypeWithCardinality<Attr>,
    ): void
    addType(
        attribute: DefaultAttributeDef | PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ) {
        if (!value) {
            if (!this.attributes.has(this.getPIDFromAttributOrPID(attribute))) {
                throw new Error(
                    `Cannot declare ${typeof attribute === "string" ? "attribute" : attribute.name} (${this.getPIDFromAttributOrPID(attribute)}) as type attribute because it is not present on this record ${this.getDebugIdentifier()}`,
                )
            }
        } else {
            this.addAttribute(attribute, value)
        }

        this.addAttribute(
            TypeAttribute,
            this.getPIDFromAttributOrPID(attribute),
        )
    }

    addProfile<P extends ProfileDef<readonly DefaultAttributeDef[]>>(
        profile: P,
        attributes: P extends ProfileDef<infer Attrs>
            ? Simplify<WithMarkers<AttrsToObj<Attrs>>>
            : never,
    ): void {
        this.addAttribute(ProfileAttribute, profile.pid)

        const mapped = new Map<
            PID,
            AttrTypeWithCardinality<DefaultAttributeDef>
        >()
        for (const [attributeName, value] of Object.entries(attributes)) {
            const attribute = profile.attributes.find(
                (attr) => attr.name === attributeName,
            )!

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
            } else if (
                Array.isArray(value) &&
                value.some((element) => isReference(element))
            ) {
                const references = value.filter((element) =>
                    isReference(element),
                )
                const primitives = value.filter(
                    (element) => typeof element !== "object",
                )

                for (const reference of references) {
                    this.addReferenceDirect(attribute.pid, reference.ref)
                }

                mapped.set(attribute.pid, primitives)
            } else {
                if (
                    (Array.isArray(value) &&
                        value.some((element) => typeof element === "object")) ||
                    (typeof value === "object" && !Array.isArray(value))
                ) {
                    console.error(
                        "Profile instance contains illegal value of type object. This might be an internal error.",
                        attributes,
                        attribute,
                        value,
                    )
                    throw new Error(
                        `Profile instance contains illegal value of type object. This might be an internal error. ${this.getDebugIdentifier()}`,
                    )
                }

                mapped.set(attribute.pid, value)
            }
        }
        this.addMap(mapped)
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
        this.addAttribute(fromAttribute, reference.toRecord)
    }

    addReference(
        fromAttribute: PID | AttributeDef<string, string, CardinalityType>,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): void {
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
        this.addAttribute(fromAttribute, target)
    }

    addReferenceBidi(
        fromAttribute: PID | AttributeDef<string, string, CardinalityType>,
        inverseAttribute: PID | AttributeDef<string, string, CardinalityType>,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): void {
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
        this.addAttribute(fromAttribute, target)
    }

    get(attribute: PID): AttributeAnyType | undefined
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

    getAll(): Map<PID, AttrTypeWithCardinality<DefaultAttributeDef>> {
        return structuredClone(this.attributes)
    }

    getType(): AttrTypeWithCardinality<typeof TypeAttribute> | undefined {
        return this.get(TypeAttribute)
    }

    getData(): AttrTypeWithCardinality<typeof DataAttribute> | undefined {
        return this.get(DataAttribute)
    }

    getProfile(): AttrTypeWithCardinality<typeof ProfileAttribute> | undefined {
        return this.get(ProfileAttribute)
    }

    getReferences(): ReferenceDeclaration[] {
        return structuredClone(this.references)
    }

    has(attribute: PID | DefaultAttributeDef): boolean {
        return this.attributes.has(this.getPIDFromAttributOrPID(attribute))
    }

    set(
        attribute: PID,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): void
    set<A extends DefaultAttributeDef>(
        attribute: A,
        value: AttrTypeWithCardinality<A>,
    ): void
    set(
        attribute: PID | DefaultAttributeDef,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): void {
        this.attributes.set(this.getPIDFromAttributOrPID(attribute), value)
        this.removeReferencesFrom(this.getPIDFromAttributOrPID(attribute))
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
    }

    protected getDebugIdentifier() {
        return `(on PID: ${this.PID})`
    }

    toJSON(): Record<string, AttrTypeWithCardinality<DefaultAttributeDef>> {
        return Object.fromEntries(this.attributes)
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
