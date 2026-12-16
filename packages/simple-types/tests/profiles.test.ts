import { describe, expect, it } from "vitest"
import { DefaultLocalFDORecord, reference } from "@fdo-sdk/primitives"
import { SIMPLE_ATTRIBUTES, SIMPLE_PROFILES } from "../src/index.js"

const PROFILE_PIDS: Record<string, string> = {
    CORE: "0.SIMPLE/CORE",
    DATA_OBJECT: "0.SIMPLE/DATA_OBJECT",
    SOFTWARE: "0.SIMPLE/SOFTWARE",
    PUBLICATION: "0.SIMPLE/PUBLICATION",
}

describe("SIMPLE_PROFILES", () => {
    it("uses the simple profile PIDs", () => {
        expect(Object.keys(SIMPLE_PROFILES)).toEqual(Object.keys(PROFILE_PIDS))
        for (const [key, profile] of Object.entries(SIMPLE_PROFILES)) {
            expect(profile.pid).toBe(PROFILE_PIDS[key])
        }
    })

    it("declares every profile attribute as a simple-type attribute", () => {
        const attributePIDs = new Set(
            Object.values(SIMPLE_ATTRIBUTES).map((attribute) => attribute.pid),
        )
        for (const profile of Object.values(SIMPLE_PROFILES)) {
            for (const attribute of profile.attributes) {
                expect(attributePIDs.has(attribute.pid)).toBe(true)
            }
        }
    })

    it("uses attribute definitions whose names match the SIMPLE_ATTRIBUTES entries", () => {
        for (const profile of Object.values(SIMPLE_PROFILES)) {
            for (const attribute of profile.attributes) {
                const matching = Object.values(SIMPLE_ATTRIBUTES).find(
                    (candidate) => candidate.pid === attribute.pid,
                )
                expect(matching?.name).toBe(attribute.name)
            }
        }
    })

    it("can be applied to FDO records and registers the profile PID at 0.FDO/Profile", () => {
        const record = DefaultLocalFDORecord.create()
        record.addProfile(SIMPLE_PROFILES.SOFTWARE, {
            softwareRepositoryType: "git",
            softwareLocation: "https://github.com/example/example",
            softwareLicense: "MIT",
            readmeLocation: "https://example.com/README.md",
        })
        expect(record.getProfile()).toBe("0.SIMPLE/SOFTWARE")
        expect(record.get(SIMPLE_ATTRIBUTES.SOFTWARE_LOCATION)).toBe(
            "https://github.com/example/example",
        )
        expect(record.get("0.SIMPLE/SOFTWARE_LOCATION")).toBe(
            "https://github.com/example/example",
        )
    })

    it("leaves optional attributes out when they are not provided", () => {
        const record = DefaultLocalFDORecord.create()
        record.addProfile(SIMPLE_PROFILES.DATA_OBJECT, {
            dataObjectLocation: "https://example.org/data/measurements.nc",
            dataObjectLicense: "CC-BY-4.0",
            mimeType: "application/netcdf",
        })
        expect(record.get("0.SIMPLE/MIME_TYPE")).toBe("application/netcdf")
        expect(record.has("0.SIMPLE/IS_PART_OF")).toBe(false)
        expect(record.has("0.SIMPLE/CREATED_WITH_SOFTWARE")).toBe(false)
    })

    it("appends the profile PID when multiple profiles are applied", () => {
        const record = DefaultLocalFDORecord.create()
        record.addProfile(SIMPLE_PROFILES.CORE, {
            owner: "Jane Doe",
            helmholtzResearchField: "Earth and Environment",
        })
        record.addProfile(SIMPLE_PROFILES.SOFTWARE, {
            softwareRepositoryType: "git",
            softwareLocation: "https://github.com/example/example",
            softwareLicense: "MIT",
        })
        expect(record.getProfile()).toEqual([
            "0.SIMPLE/CORE",
            "0.SIMPLE/SOFTWARE",
        ])
    })

    it("adds references to other records through profile reference attributes", () => {
        const software = DefaultLocalFDORecord.createLocal(
            "LOCAL/software/tools",
        )
        const data = DefaultLocalFDORecord.createLocal(
            "LOCAL/data-object/measurements",
        )
        data.addProfile(SIMPLE_PROFILES.DATA_OBJECT, {
            dataObjectLocation: "https://example.org/data/measurements.nc",
            dataObjectLicense: "CC-BY-4.0",
            mimeType: "application/netcdf",
            createdWithSoftware: reference(software),
        })
        expect(data.get(SIMPLE_ATTRIBUTES.CREATED_WITH_SOFTWARE)).toBe(
            "LOCAL/software/tools",
        )
        expect(data.getReferences()).toEqual([
            {
                direction: "uni",
                fromAttribute: "0.SIMPLE/CREATED_WITH_SOFTWARE",
                toRecord: "LOCAL/software/tools",
            },
        ])
    })

    it("can be applied to an FDO record in a graph", () => {
        const record = DefaultLocalFDORecord.createLocal(
            "LOCAL/software/climate-tools",
        )
        record.addProfile(SIMPLE_PROFILES.SOFTWARE, {
            softwareRepositoryType: "git",
            softwareLocation: "https://github.com/example/climate-tools",
            softwareLicense: "MIT",
        })
        expect(record.getProfile()).toBe("0.SIMPLE/SOFTWARE")
        expect(record.get(SIMPLE_ATTRIBUTES.SOFTWARE_LOCATION)).toBe(
            "https://github.com/example/climate-tools",
        )
    })
})
