import { describe, expect, it } from "vitest"
import { DefaultFDORecord, reference } from "@fdo-sdk/primitives"
import { SIMPLE_ATTRIBUTES } from "../src/index.js"

const ATTRIBUTE_PIDS: Record<string, string> = {
    OWNER: "0.SIMPLE/OWNER",
    HELMHOLTZ_RESEARCH_FIELD: "0.SIMPLE/HELMHOLTZ_RESEARCH_FIELD",
    PROFILE: "0.SIMPLE/PROFILE",
    SOFTWARE_REPOSITORY_TYPE: "0.SIMPLE/SOFTWARE_REPOSITORY_TYPE",
    SOFTWARE_LOCATION: "0.SIMPLE/SOFTWARE_LOCATION",
    SOFTWARE_LICENSE: "0.SIMPLE/SOFTWARE_LICENSE",
    README_LOCATION: "0.SIMPLE/README_LOCATION",
    DATA_OBJECT_LOCATION: "0.SIMPLE/DATA_OBJECT_LOCATION",
    DATA_OBJECT_LICENSE: "0.SIMPLE/DATA_OBJECT_LICENSE",
    MIME_TYPE: "0.SIMPLE/MIME_TYPE",
    DOI: "0.SIMPLE/DOI",
    PUBLICATION_TITLE: "0.SIMPLE/PUBLICATION_TITLE",
    PUBLICATION_CREATOR: "0.SIMPLE/PUBLICATION_CREATOR",
    VERSION: "0.SIMPLE/VERSION",
    PUBLICATION_DATE: "0.SIMPLE/PUBLICATION_DATE",
    CREATION_DATE: "0.SIMPLE/CREATION_DATE",
    IS_PART_OF: "0.SIMPLE/IS_PART_OF",
    HAS_PART: "0.SIMPLE/HAS_PART",
    CREATED_WITH_SOFTWARE: "0.SIMPLE/CREATED_WITH_SOFTWARE",
    LOCAL_ID: "0.SIMPLE/LOCAL_ID",
}

describe("SIMPLE_ATTRIBUTES", () => {
    it("covers every simple type with its expected PID", () => {
        expect(Object.keys(SIMPLE_ATTRIBUTES)).toEqual(
            Object.keys(ATTRIBUTE_PIDS),
        )
        for (const [key, attribute] of Object.entries(SIMPLE_ATTRIBUTES)) {
            expect(attribute.pid).toBe(ATTRIBUTE_PIDS[key])
            expect(attribute.name.length).toBeGreaterThan(0)
        }
    })

    it("can be set and read on FDO records", () => {
        const record = new DefaultFDORecord()
        record.set(SIMPLE_ATTRIBUTES.OWNER, "0000-0002-1825-0097")
        expect(record.get(SIMPLE_ATTRIBUTES.OWNER)).toBe("0000-0002-1825-0097")
        expect(record.get("0.SIMPLE/OWNER")).toBe("0000-0002-1825-0097")
    })

    it("supports array values for multi-valued attributes", () => {
        const record = new DefaultFDORecord()
        record.set(SIMPLE_ATTRIBUTES.PUBLICATION_CREATOR, [
            "0000-0002-1825-0097",
            "0000-0003-4045-3566",
        ])
        expect(record.get(SIMPLE_ATTRIBUTES.PUBLICATION_CREATOR)).toEqual([
            "0000-0002-1825-0097",
            "0000-0003-4045-3566",
        ])
    })

    it("labels relations to other FDO records as profile references", () => {
        expect(SIMPLE_ATTRIBUTES.PROFILE.defType).toBe("profileRef")
        expect(SIMPLE_ATTRIBUTES.IS_PART_OF.defType).toBe("profileRef")
        expect(SIMPLE_ATTRIBUTES.HAS_PART.defType).toBe("profileRef")
        expect(SIMPLE_ATTRIBUTES.CREATED_WITH_SOFTWARE.defType).toBe(
            "profileRef",
        )
    })

    it("restricts the profile attribute to the simple profiles", () => {
        expect(SIMPLE_ATTRIBUTES.PROFILE.allowedProfiles).toEqual([
            "0.SIMPLE/CORE",
            "0.SIMPLE/DATA_OBJECT",
            "0.SIMPLE/SOFTWARE",
            "0.SIMPLE/PUBLICATION",
        ])
    })

    it("accepts reference markers where the value type allows them", () => {
        const record = new DefaultFDORecord()
        record.set(
            SIMPLE_ATTRIBUTES.CREATED_WITH_SOFTWARE,
            reference("LOCAL/software/tools"),
        )
        expect(record.get(SIMPLE_ATTRIBUTES.CREATED_WITH_SOFTWARE)).toEqual({
            mark: "reference",
            ref: { direction: "uni", toRecord: "LOCAL/software/tools" },
        })
    })

    it("accepts plain identifiers on the profile attribute", () => {
        const record = new DefaultFDORecord()
        record.set(SIMPLE_ATTRIBUTES.PROFILE, "0.SIMPLE/SOFTWARE")
        expect(record.get(SIMPLE_ATTRIBUTES.PROFILE)).toBe("0.SIMPLE/SOFTWARE")
    })
})
