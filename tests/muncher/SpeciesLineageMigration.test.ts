import SpeciesLineageMigration from "../../src/muncher/SpeciesLineageMigration";

const PACK = "Compendium.world.ddb-species.Item";
const uuid = (id: string) => `${PACK}.${id}`;

function doc(id: string, { retired = false, grants = [] as string[], pool = [] as string[] } = {}) {
  return {
    uuid: uuid(id),
    flags: { ddbimporter: { isLineage: retired } },
    system: {
      advancement: {
        grant: { type: "ItemGrant", configuration: { items: grants.map((g) => ({ uuid: uuid(g) })) } },
        choice: { type: "ItemChoice", configuration: { pool: pool.map((p) => ({ uuid: uuid(p) })) } },
      },
    },
  };
}

describe("SpeciesLineageMigration.advancementReferences", () => {
  it("collects granted, offered and recorded uuids", () => {
    const refs = SpeciesLineageMigration.advancementReferences({
      a: { type: "ItemGrant", configuration: { items: [{ uuid: "A" }, "B"] }, value: { added: { x1: "C" } } },
      b: { type: "ItemChoice", configuration: { pool: [{ uuid: "D" }] }, value: { added: { 1: { x2: "E" } } } },
    });
    expect(refs.sort()).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("collects an owned item's sources", () => {
    const refs = SpeciesLineageMigration.itemReferences({
      _stats: { compendiumSource: "S1" },
      flags: { core: { sourceId: "S2" }, dnd5e: { sourceId: "S3" } },
      system: {},
    });
    expect(refs).toEqual(["S1", "S2", "S3"]);
  });
});

describe("SpeciesLineageMigration.plan", () => {
  it("deletes retired documents nothing uses and keeps the rest of the pack out of it", () => {
    const plan = SpeciesLineageMigration.plan([
      doc("elf", { grants: ["fey"] }),
      doc("fey"),
      doc("drowSpecies", { retired: true, grants: ["drowTrait"] }),
      doc("drowTrait", { retired: true }),
    ], new Set());
    expect(plan.keep).toEqual([]);
    expect(plan.remove.sort()).toEqual([uuid("drowSpecies"), uuid("drowTrait")]);
  });

  it("keeps what an actor uses and every document its advancements reach", () => {
    const plan = SpeciesLineageMigration.plan([
      doc("drowSpecies", { retired: true, grants: ["lineageTrait"] }),
      doc("lineageTrait", { retired: true, pool: ["drowOption", "woodOption"] }),
      doc("drowOption", { retired: true }),
      doc("woodOption", { retired: true }),
      doc("woodSpecies", { retired: true, grants: ["woodOnly"] }),
      doc("woodOnly", { retired: true }),
    ], new Set([uuid("drowSpecies")]));
    expect(plan.keep.sort()).toEqual([uuid("drowOption"), uuid("drowSpecies"), uuid("lineageTrait"), uuid("woodOption")].sort());
    expect(plan.remove.sort()).toEqual([uuid("woodOnly"), uuid("woodSpecies")]);
  });

  it("keeps a retired document a staying document still grants", () => {
    const plan = SpeciesLineageMigration.plan([
      doc("newSpecies", { grants: ["oldTrait"] }),
      doc("oldTrait", { retired: true }),
    ], new Set());
    expect(plan.keep).toEqual([uuid("oldTrait")]);
    expect(plan.remove).toEqual([]);
  });

  it("only retires the targeted documents", () => {
    const plan = SpeciesLineageMigration.plan([
      doc("elfOld", { retired: true }),
      doc("gnomeOld", { retired: true, grants: ["elfShared"] }),
      doc("elfShared", { retired: true }),
    ], new Set(), new Set([uuid("elfOld"), uuid("elfShared")]));
    // the untargeted Gnome document stays, so what it grants stays too
    expect(plan.keep).toEqual([uuid("elfShared")]);
    expect(plan.remove).toEqual([uuid("elfOld")]);
  });

  it("retires the targeted documents whether or not they carry isLineage", () => {
    // an option an earlier munch built under DDB's name, replaced by its lineage document
    const plan = SpeciesLineageMigration.plan([
      doc("ancestryTrait", { pool: ["blackAncestor"] }),
      doc("blackAncestor"),
      doc("oldBlack", { grants: ["acidBreath"] }),
      doc("acidBreath"),
    ], new Set(), new Set([uuid("oldBlack")]));
    expect(plan.keep).toEqual([]);
    expect(plan.remove).toEqual([uuid("oldBlack")]);
  });
});
