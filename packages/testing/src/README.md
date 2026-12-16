1. Validate Profiles
2. Fetch all profiles in the 0.FDO/Profile attribute (do not re-fetch profiles that are already in the graph) (first
   level)
3. For each fetched profile, fetch all profiles in the 0.FDO/Extends attribute (do not re-fetch profiles that are
   already in the graph) (second level)
4. Repeat 3. for all extends profiles
5. Starting from first-level profiles, add the required attributes from 0.FDO/Attribute to a PID-PID map, where values
   can be attribute PIDs and refined attributes (cardinality + attribute PID)
6. Continue adding required attributes with second-level profiles and so on. In case of conflict, emit a warning and
   keep the first definition of the conflicting attribute
7. Fetch attribute definitions for all attributes on the record and all attributes from profiles
    1. Each attribute has different mechanisms for sub-attributes, fetch the entire resulting graph (do not re-fetch
       attributes already present in the graph)
8. Go over all profile-mandatory attributes and check their presence (drop out if attribute cardinality allows 0..)
9. Go over all attributes and validate them, potentially overriding cardinality from the profile attribute requirements
   (refined attributes)

Validator must be able to handle cycles gracefully (emit warning, drop validation only as far as necessary, continue)