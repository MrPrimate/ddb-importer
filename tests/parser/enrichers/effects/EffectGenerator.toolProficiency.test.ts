import EffectGenerator from "../../../../src/parser/enrichers/effects/EffectGenerator";

// Item tool proficiencies must not be custom changes: dnd5e builds a complete tool entry for a
// non-custom change to a tool the actor lacks, while a custom change falls to module hooks (DAE's
// leaves an entry with no roll, and dnd5e's tool preparation then throws).

const ddb: any = {
  character: {
    classes: [],
    modifiers: { class: [], race: [], background: [], feat: [], item: [], condition: [] },
    optionalClassFeatures: [],
    options: { class: [] },
    choices: { class: [] },
  },
};

const buildGenerator = (grantedModifiers: any[]): any => {
  return new (EffectGenerator as any)({
    ddb,
    character: { flags: {}, system: {} },
    ddbItem: {
      definition: {
        name: "Test Item",
        grantedModifiers,
        isConsumable: false,
        canEquip: true,
        canAttune: false,
      },
    },
    document: { name: "Test Item", effects: [], flags: {} },
    type: "item",
    isCompendiumItem: true,
  });
};

const proficiency = (subType: string, friendlySubtypeName: string): any => ({
  type: "proficiency",
  subType,
  friendlySubtypeName,
  restriction: "",
  bonusTypes: [],
  fixedValue: null,
  value: null,
  dice: null,
});

const toolChanges = (generator: any): any[] =>
  generator.effect.system.changes.filter((c: any) => c.key.startsWith("system.tools."));

describe("EffectGenerator._addProficiencies tools", () => {
  it("upgrades the tool to proficient and sets its ability without custom changes", () => {
    const generator = buildGenerator([proficiency("smiths-tools", "Smith's Tools")]);
    generator._addProficiencies();
    const changes = toolChanges(generator);
    expect(changes).toEqual([
      expect.objectContaining({ key: "system.tools.smith.value", type: "upgrade", value: "1" }),
      expect.objectContaining({ key: "system.tools.smith.ability", type: "override" }),
    ]);
    expect(changes.some((c: any) => c.type === "custom")).toBe(false);
  });

  it("writes no roll bonus change, as dnd5e creates the roll data with the entry", () => {
    const generator = buildGenerator([proficiency("thieves-tools", "Thieves' Tools")]);
    generator._addProficiencies();
    expect(toolChanges(generator).map((c: any) => c.key)).toEqual([
      "system.tools.thief.value",
      "system.tools.thief.ability",
    ]);
  });
});
