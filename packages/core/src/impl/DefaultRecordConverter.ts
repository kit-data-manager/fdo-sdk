import type {
    AnyAttributeDef,
    CardinalityType,
    CompleteFDORecord,
    DefaultAttributeDef,
    DefaultProfileDef,
    ReadOnlyFDOGraph,
    ReadOnlyFDORecord,
    RecordConverter,
} from "../interfaces/index.js"
import { Profile } from "./Profile.js"
import {
    AllowedAttributeInAttrRefAttribute,
    AllowedAttributeInCombinationAttribute,
    AllowedAttributeInUnionAttribute,
    AllowedPlainNameInAttrRefAttribute,
    AllowedProfileInProfileRefAttribute,
    AttributeAttribute,
    AttributeDefAttrRefProfile,
    AttributeDefCombProfile,
    AttributeDefProfile,
    AttributeDefProfileRefProfile,
    AttributeDefSyntaxProfile,
    AttributeDefUnionProfile,
    AttributeDefVocabularyRefProfile,
    BlacklistAttribute,
    CardinalityAttribute,
    DataAttribute,
    DenyAdditionalAttributesAttribute,
    DescriptionAttribute,
    ExtendsAttribute,
    ImportVocabularyAttribute,
    NameAttribute,
    NumericIntervalAttribute,
    PrimitiveDataTypeAttribute,
    ProfileDefProfile,
    RegexAttribute,
    SPARQLCheckAttribute,
    TypeAttribute,
    ValidationStrategyForCombinationAttribute,
    WhitelistAttribute,
} from "../type-system/index.js"
import type { PID } from "../types.js"
import { DefaultFDORecord } from "./DefaultFDORecord.js"
import { assertIsComplete, toArray } from "../utils.js"
import { Attribute } from "./Attribute.js"

/**
 * {@link RecordConverter} implementation that resolves referenced records
 * (union and combination members, profile attributes) through the given
 * graph, obtained through {@link GraphResolver}
 */
export class DefaultRecordConverter implements RecordConverter {
    isAttributeDefRecord(record: ReadOnlyFDORecord): boolean {
        return (
            record.getType() === "0.FDO/Profile" &&
            (record.getProfile() === "0.FDO/AttributeDef" ||
                record.getProfile() === "0.FDO/AttributeDefSyntax" ||
                record.getProfile() === "0.FDO/AttributeDefProfileRef" ||
                record.getProfile() === "0.FDO/AttributeDefAttrRef" ||
                record.getProfile() === "0.FDO/AttributeDefComb" ||
                record.getProfile() === "0.FDO/AttributeDefUnion" ||
                record.getProfile() === "0.FDO/AttributeDefVocabularyRef")
        )
    }

    isProfileDefRecord(record: ReadOnlyFDORecord): boolean {
        return (
            record.getType() === "0.FDO/Profile" &&
            record.getProfile() === "0.FDO/ProfileDef"
        )
    }

    recordToProfile(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
    ): DefaultProfileDef {
        if (!this.isProfileDefRecord(record)) {
            throw new Error(
                "Cannot convert a record to a profile that fails the RecordConverter.isProfileDefRecord test",
            )
        }

        const pid = this.requirePID(record)

        return Profile.make({
            pid,
            name: record.get(NameAttribute) ?? pid,
            description: record.get(DescriptionAttribute),
            denyAdditionalAttributes: record.get(
                DenyAdditionalAttributesAttribute,
            ),
            extends: record.get(ExtendsAttribute),
            attributes: this.profileAttributes(record, graph, new Set<PID>()),
        })
    }

    recordToAttribute(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
    ): AnyAttributeDef {
        return this.attributeFromRecord(record, graph, new Set<PID>())
    }

    attributeToRecord(attribute: AnyAttributeDef): CompleteFDORecord {
        return this.attributeToRecordAny(attribute)
    }

    profileToRecord(profile: DefaultProfileDef): CompleteFDORecord {
        const record = DefaultFDORecord.create(profile.pid)
        record.set(TypeAttribute, "0.FDO/Profile")
        record.set(DataAttribute, "self")
        record.addProfile(ProfileDefProfile, {
            FDO_resource_name: profile.name,
            FDO_resource_description: profile.description,
            FDO_attribute: profile.attributes.map((a) => a.pid),
            FDO_extends_profile: profile.extends,
            FDO_prohibition_of_additional_attributes:
                profile.denyAdditionalAttributes,
        })

        assertIsComplete(record)

        return record
    }

    private attributeToRecordAny(
        attribute: AnyAttributeDef,
    ): CompleteFDORecord {
        const record = DefaultFDORecord.create(attribute.pid)
        record.set(TypeAttribute, "0.FDO/Profile")
        record.set(DataAttribute, "self")

        switch (attribute.defType) {
            case "base": {
                record.addProfile(AttributeDefProfile, {
                    FDO_cardinality: attribute.cardinality,
                    FDO_resource_name: attribute.name,
                    FDO_resource_description: attribute.description,
                    FDO_validation_strategy_for_combination:
                        attribute.validationStrategyForCombination,
                })
                break
            }
            case "syntax": {
                record.addProfile(AttributeDefSyntaxProfile, {
                    FDO_cardinality: attribute.cardinality,
                    FDO_resource_name: attribute.name,
                    FDO_resource_description: attribute.description,
                    FDO_validation_strategy_for_combination:
                        attribute.validationStrategyForCombination,
                    FDO_primitive_data_type: attribute.primitiveDataType,
                    FDO_whitelist: toMutable(attribute.whitelist),
                    FDO_blacklist: attribute.blacklist,
                    FDO_numeric_interval: attribute.numericInterval,
                    FDO_regular_expression: attribute.regex,
                })
                break
            }
            case "profileRef": {
                record.addProfile(AttributeDefProfileRefProfile, {
                    FDO_cardinality: attribute.cardinality,
                    FDO_resource_name: attribute.name,
                    FDO_resource_description: attribute.description,
                    FDO_validation_strategy_for_combination:
                        attribute.validationStrategyForCombination,
                    FDO_allowed_profile_in_profile_ref:
                        attribute.allowedProfiles,
                })
                break
            }
            case "attrRef": {
                record.addProfile(AttributeDefAttrRefProfile, {
                    FDO_cardinality: attribute.cardinality,
                    FDO_resource_name: attribute.name,
                    FDO_resource_description: attribute.description,
                    FDO_validation_strategy_for_combination:
                        attribute.validationStrategyForCombination,
                    FDO_allowed_attribute_in_attr_ref:
                        attribute.allowedAttributes,
                    FDO_allowed_plain_name_in_attr_ref:
                        attribute.allowedPlainNames,
                })
                break
            }
            case "combination": {
                record.addProfile(AttributeDefCombProfile, {
                    FDO_cardinality: attribute.cardinality,
                    FDO_resource_name: attribute.name,
                    FDO_resource_description: attribute.description,
                    FDO_validation_strategy_for_combination:
                        attribute.validationStrategyForCombination,
                    FDO_allowed_attribute_in_combination:
                        attribute.allowedAttributesInCombination?.map(
                            (m) => m.pid,
                        ),
                })
                break
            }
            case "union": {
                record.addProfile(AttributeDefUnionProfile, {
                    FDO_cardinality: attribute.cardinality,
                    FDO_resource_name: attribute.name,
                    FDO_resource_description: attribute.description,
                    FDO_validation_strategy_for_combination:
                        attribute.validationStrategyForCombination,
                    FDO_allowed_attribute_in_union:
                        attribute.allowedAttributesInUnion?.map((m) => m.pid),
                })
                break
            }
            case "vocabulary": {
                record.addProfile(AttributeDefVocabularyRefProfile, {
                    FDO_cardinality: attribute.cardinality,
                    FDO_resource_name: attribute.name,
                    FDO_resource_description: attribute.description,
                    FDO_validation_strategy_for_combination:
                        attribute.validationStrategyForCombination,
                    FDO_vocabulary_import: attribute.importVocabulary,
                    FDO_vocabulary_SPARQL_check: attribute.SPARQLCheck,
                })
                break
            }
        }

        assertIsComplete(record)

        return record
    }

    private profileAttributes(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
        seen: Set<PID>,
    ): AnyAttributeDef[] {
        const attributes = record.get(AttributeAttribute)
        if (attributes === undefined) return []

        return toArray(attributes).map((value) => {
            if (typeof value === "string") {
                return this.attributeNamed(value, graph, seen)
            }
            return Attribute.makeRefined(
                this.attributeNamed(value.FDO_basic_attribute, graph, seen),
                value.FDO_cardinality as CardinalityType,
            ) as AnyAttributeDef
        })
    }

    private attributeFromRecord(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
        seen: Set<PID>,
    ): AnyAttributeDef {
        if (!this.isAttributeDefRecord(record)) {
            throw new Error(
                "Cannot convert a record to an attribute that fails the RecordConverter.isAttributeDefRecord test",
            )
        }

        const pid = this.requirePID(record)
        if (seen.has(pid)) {
            throw new Error(
                `Cannot convert attribute ${pid}: its definition is circular`,
            )
        }
        const membersSeen = new Set(seen).add(pid)

        const shared = {
            pid,
            name: toArray(record.get(NameAttribute))[0]!,
            description: record.get(DescriptionAttribute),
            cardinality: record.get(CardinalityAttribute) as CardinalityType,
            validationStrategyForCombination: record.get(
                ValidationStrategyForCombinationAttribute,
            ),
        }

        if (record.hasProfile(AttributeDefProfile)) {
            return Attribute.makeBase(shared)
        } else if (record.hasProfile(AttributeDefSyntaxProfile)) {
            return Attribute.makeSyntax({
                ...shared,
                primitiveDataType: record.get(PrimitiveDataTypeAttribute),
                regex: record.get(RegexAttribute),
                numericInterval: record.get(NumericIntervalAttribute) as
                    `${"[" | "("}${number}, ${number}${"]" | ")"}` | undefined,
                blacklist: record.get(BlacklistAttribute),
                whitelist: record.get(WhitelistAttribute),
            })
        } else if (record.hasProfile(AttributeDefAttrRefProfile)) {
            return Attribute.makeAttrRef({
                ...shared,
                allowedAttributes: record.get(
                    AllowedAttributeInAttrRefAttribute,
                ),
                allowedPlainNames: record.get(
                    AllowedPlainNameInAttrRefAttribute,
                ),
            })
        } else if (record.hasProfile(AttributeDefProfileRefProfile)) {
            return Attribute.makeProfileRef({
                ...shared,
                allowedProfiles: record.get(
                    AllowedProfileInProfileRefAttribute,
                ),
            })
        } else if (record.hasProfile(AttributeDefCombProfile)) {
            return Attribute.makeCombination({
                ...shared,
                allowedAttributesInCombination: this.combinationMembers(
                    record,
                    graph,
                    membersSeen,
                ),
            }) as AnyAttributeDef
        } else if (record.hasProfile(AttributeDefUnionProfile)) {
            return Attribute.makeUnion({
                ...shared,
                allowedAttributesInUnion: this.unionMembers(
                    record,
                    graph,
                    membersSeen,
                ),
            }) as AnyAttributeDef
        } else if (record.hasProfile(AttributeDefVocabularyRefProfile)) {
            return Attribute.makeVocabulary({
                ...shared,
                importVocabulary: toArray(
                    record.get(ImportVocabularyAttribute),
                )[0]!,
                SPARQLCheck: record.get(SPARQLCheckAttribute),
            })
        } else {
            throw new Error(
                "The given record does not conform to any attribute definition profile",
            )
        }
    }

    private unionMembers(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
        seen: Set<PID>,
    ): DefaultAttributeDef[] {
        const members = record.get(AllowedAttributeInUnionAttribute)
        if (members === undefined) return []
        return toArray(members).map((pid) =>
            this.attributeNamed(pid, graph, seen),
        )
    }

    private combinationMembers(
        record: ReadOnlyFDORecord,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
        seen: Set<PID>,
    ): DefaultAttributeDef[] {
        const members = record.get(AllowedAttributeInCombinationAttribute)
        if (members === undefined) return []
        return toArray(members).map((value) => {
            if (typeof value === "string") {
                return this.attributeNamed(value, graph, seen)
            }
            return Attribute.makeRefined(
                this.attributeNamed(value.FDO_basic_attribute, graph, seen),
                value.FDO_cardinality as CardinalityType,
            )
        })
    }

    private attributeNamed(
        pid: PID,
        graph: ReadOnlyFDOGraph<CompleteFDORecord>,
        seen: Set<PID>,
    ): AnyAttributeDef {
        const record = graph.get(pid)
        if (record === undefined) {
            throw new Error(
                `Cannot convert attribute ${pid}: it is not part of the given validation graph`,
            )
        }
        return this.attributeFromRecord(record, graph, seen)
    }

    private requirePID(record: ReadOnlyFDORecord): PID {
        if (record.PID === undefined) {
            throw new Error(
                "Cannot convert a record into a definition that has no PID",
            )
        }
        return record.PID
    }
}

/**
 * Make a possibly-readonly whitelist writable so it can be written into a
 * record, where values must be mutable strings.
 */
function toMutable(
    value: string | readonly string[] | undefined,
): string | string[] | undefined {
    if (value === undefined || typeof value === "string") return value
    return [...value]
}
