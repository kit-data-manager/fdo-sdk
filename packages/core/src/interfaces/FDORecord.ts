import type {
    ExtractMandatoryAttrNames,
    Has,
    LocalID,
    PID,
    ProfileAttrObject,
    ReferenceDeclaration,
    RestrictToProfileAttributes,
    ToString,
    WithMarkers,
} from "../types.js"
import type { Attribute, DefaultProfileDef } from "../index.js"
import type {
    AttributeDef,
    AttrTypeWithCardinality,
    CardinalityType,
    DefaultAttributeDef,
} from "./AttributeDef.js"
import {
    DataAttribute,
    ProfileAttribute,
    TypeAttribute,
} from "../type-system/index.js"

/**
 * Either a {@link LocalFDORecord} or a {@link FDORecord} with a PID
 */
export type IdentifiableFDORecord<EnsuredAttributes extends string = never> =
    | LocalFDORecord<EnsuredAttributes>
    | (FDORecord<EnsuredAttributes> & { PID: PID })

/**
 * Represents a single FDO record that has a {@link LocalID} and is optionally associated with a registered {@link PID}.
 * Useful for creating mappings from data to metadata where records can be associated consistently through their {@link LocalID}.
 *
 * A record consists of attributes, each with one or more values. Each attribute
 * is uniquely identified by its {@link PID}.
 */
export type LocalFDORecord<EnsuredAttributes extends string = never> =
    FDORecord<EnsuredAttributes> & {
        /**
         * The locally unique identifier of this record
         */
        readonly localID: LocalID
    }

/**
 * Represents a single FDO record that has a registered {@link PID} and all required
 * attributes.
 *
 * A record consists of attributes, each with one or more values. Each attribute
 * is uniquely identified by its {@link PID}.
 */
export type CompleteFDORecord<EnsuredAttributes extends string = never> =
    FDORecord<
        | EnsuredAttributes
        | typeof DataAttribute.name
        | typeof TypeAttribute.name
        | typeof ProfileAttribute.name
    > & {
        /**
         * The globally unique and registered identifier of this record.
         */
        readonly PID: PID
    }

/**
 * Represents a single FDO record that has a registered {@link PID}
 * and a localID {@link LocalID}.
 *
 * A record consists of attributes, each with one or more values. Each attribute
 * is uniquely identified by its {@link PID}.
 */
export type CompleteLocalFDORecord<EnsuredAttributes extends string = never> =
    CompleteFDORecord<EnsuredAttributes> & LocalFDORecord<EnsuredAttributes>

/**
 * Represents a single FDO record that is optionally associated with a registered {@link PID}.
 *
 * A record consists of attributes, each with one or more values. Each attribute
 * is uniquely identified by its {@link PID}.
 */
export interface FDORecord<
    EnsuredAttributes extends string = never,
> extends ReadOnlyFDORecord<EnsuredAttributes> {
    /**
     * Set the value of the specified attribute. Will add the attribute to the record
     * if it does not exist yet. Will replace (all) existing value(s) of this attribute
     * with the specified value.
     * @param attribute {@link PID} of the attribute or {@link AttributeDef} attribute definition.
     * @param value New value of the attribute. Can be an array to add multiple values, if allowed by the attribute.
     */
    set(
        attribute: PID,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this
    set<A extends DefaultAttributeDef>(
        attribute: A,
        value: AttrTypeWithCardinality<A>,
    ): this & Has<A["name"]>

    /**
     * Remove the attribute and all its values from the record
     * @param attribute {@link PID} or {@link Attribute} instance of the attribute
     */
    remove(attribute: PID | DefaultAttributeDef): FDORecord

    /**
     * Add the contents of another record to this record. This method does not
     * override existing data.
     * @param record Other {@link FDORecord} to copy attributes from
     */
    addRecord(record: FDORecord): this

    /**
     * Add a non-data attribute to the record. This method does not override existing
     * values.
     * @param attribute {@link Attribute} instance of the attribute
     * @param value New value of the attribute. Can be an array to add multiple values, if allowed by the attribute.
     */

    add(
        attribute: PID,
        value: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this
    add<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value: AttrTypeWithCardinality<Attr>,
    ): this & Has<Attr["name"]>

    /**
     * Add a data attribute to the record. This method adds to the value of the
     * 0.FDO/Data attribute and adds data to the `attribute` attribute
     * @param attribute {@link Attribute} instance of the attribute
     * @param value New value of the attribute. Can be an array to add multiple values, if allowed by the attribute. Can be left empty if the attribute is already present.
     */
    addData(
        attribute: PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this & Has<typeof DataAttribute.name>
    addData<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value?: AttrTypeWithCardinality<Attr>,
    ): this & Has<typeof DataAttribute.name> & Has<Attr["name"]>

    /**
     * Add a type attribute to the record. This method adds to the value of the
     * 0.FDO/Type attribute and adds data to the `attribute` attribute
     * @param attribute {@link Attribute} instance of the attribute
     * @param value New value of the attribute. Can be an array to add multiple values, if allowed by the attribute. Can be left empty if the attribute is already present.
     */
    addType(
        attribute: PID,
        value?: AttrTypeWithCardinality<DefaultAttributeDef>,
    ): this & Has<typeof TypeAttribute.name>
    addType<Attr extends DefaultAttributeDef>(
        attribute: Attr,
        value?: AttrTypeWithCardinality<Attr>,
    ): this & Has<typeof TypeAttribute.name> & Has<Attr["name"]>

    /**
     * Add a profile to this record by specifying a profile and all attributes
     * coming from that profile. Use {@link reference}, {@link referenceBidi} to create
     * references and use {@link skip} to skip mandatory attributes or {@link keep}
     * to keep mandatory attributes (throw if the mandatory attribute is not defined)
     * @param profile The profile instance to add
     * @param attributes All mandatory and optionally also optional attributes of the profile
     */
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
        Has<ToString<keyof DefinedAttributes> | typeof ProfileAttribute.name>

    /**
     * Add a unidirectional reference from this record to another record. The target record must either
     * be known locally or be resolvable via its PID
     * @param fromAttribute The attribute of this record where the reference will be placed
     * @param toRecord the record that should be referenced, or a local ID ({@link LocalID}) or {@link PID} of the referenced record. Must either
     * be known locally or be resolvable via its PID
     * @see {@link FDORecord.addReferenceBidi} for bidirectional references
     */
    addReference(
        fromAttribute: PID,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this

    addReference<A extends DefaultAttributeDef>(
        fromAttribute: A,
        toRecord: PID | LocalID | IdentifiableFDORecord,
    ): this & Has<A["name"]>

    /**
     * Add a bidirectional reference from this record to another record and back.
     * The target record must be in the current local or remote graph in order to
     * create the back-reference
     * @param fromAttribute The attribute of this record where the reference will be placed
     * @param inverseAttribute The attribute of the target record where the back-reference will be placed
     * @param toRecord the record that should be referenced, or a local ID ({@link LocalID}) or {@link PID} of the referenced record. Must either
     * be known locally or be resolvable via its PID
     * @see {@link FDORecord.addReference} for unidirectional references
     */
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
}

/**
 * Represents a single FDO record that is optionally associated with a registered {@link PID}. Read-only.
 *
 * A record consists of attributes, each with one or more values. Each attribute
 * is uniquely identified by its {@link PID}.
 */
export interface ReadOnlyFDORecord<EnsuredAttributes extends string = never> {
    readonly "~attributes": { [K in EnsuredAttributes]: true }

    /**
     * The globally unique and registered identifier of this record. Undefined
     * only if this record has not been published yet.
     */
    readonly PID: PID | undefined

    /**
     * Retrieve the values(s) of an attribute in this record.
     * @param attribute {@link PID} or {@link Attribute} instance of the attribute
     * @returns the value of the attribute, or undefined if the attribute is not present on this record
     */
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

    /**
     * Get a map of all attributes present on this record
     * @returns a map of attribute PIDs to attribute values
     */
    asMap(): Map<PID, AttrTypeWithCardinality<DefaultAttributeDef>>

    /**
     * The FDO type gives a hint to a machine how the identified resource may be processed. It points to the attribute that further specifies the FDO type.
     */
    getType(
        this: Has<typeof TypeAttribute.name>,
    ): AttrTypeWithCardinality<typeof TypeAttribute>
    getType(): AttrTypeWithCardinality<typeof TypeAttribute> | undefined

    /**
     * This attribute is the entry point to find the data associated with an FDO. If the identified resource is physical or conceptual, the string "self" is used. If the resource it digital, this attribute points to the Attribute that references the digital resource.
     */
    getData(
        this: Has<typeof DataAttribute.name>,
    ): AttrTypeWithCardinality<typeof DataAttribute>
    getData(): AttrTypeWithCardinality<typeof DataAttribute> | undefined

    /**
     * Get the PIDs of profiles this record conforms to. Can be used for validation.
     */
    getProfile(
        this: Has<typeof ProfileAttribute.name>,
    ): AttrTypeWithCardinality<typeof ProfileAttribute>
    getProfile(): AttrTypeWithCardinality<typeof ProfileAttribute> | undefined

    /**
     * Get a list of outgoing references from this record to other records. Locally
     * used to realize bidirectional references when the FDO Graph is published.
     *
     * Only contains references that were added to this record using {@link FDORecord.addReference}
     * or {@link FDORecord.addReferenceBidi} or similar
     */
    getReferences(): ReferenceDeclaration[]

    /**
     * Check whether a specific attribute is present on this record
     * @param attribute {@link PID} or {@link Attribute} instance of the attribute
     */
    has(attribute: PID): boolean
    has<A extends DefaultAttributeDef>(
        attribute: A,
    ): this is this &
        Has<A extends AttributeDef<infer Name, any, any> ? Name : never>

    hasProfile(profile: PID): boolean
    hasProfile<P extends DefaultProfileDef>(
        profile: P,
    ): this is this & Has<ExtractMandatoryAttrNames<P>>

    /**
     * Returns the contents of this record in a plain format, to be used with
     * {@link JSON.stringify}.
     * @param withIdentifiers Whether to add the identifiers of this record to
     * the output. Only considers identifiers that would normally not be part
     * of the record itself (like its PID)
     */
    toJSON(
        withIdentifiers?: boolean,
    ): Record<string, AttrTypeWithCardinality<DefaultAttributeDef>>

    /**
     * Returns the content of this record as a string, mainly useful for
     * logging and debugging.May contain additional attributes like PID
     * and LocalID, depending on the Record implementation.
     */
    toString(): string
}
