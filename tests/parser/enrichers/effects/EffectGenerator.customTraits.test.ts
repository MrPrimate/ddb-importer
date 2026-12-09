import EffectGenerator from "../../../../src/parser/enrichers/effects/EffectGenerator";

// dnd5e splits a custom trait on semicolons, so an added custom entry must lead with one or it runs
// into whatever the actor already lists.

const ddb: any = {
  character: {
    classes: [],
    modifiers: { class: [], race: [], background: [], feat: [], item: [], condition: [] },
    optionalClassFeatures: [],
    options: { class: [] },
    choices: { class: [] },
  },
};

const buildGenerator = (): any => new (EffectGenerator as any)({
  ddb,
  character: { flags: {}, system: {} },
  ddbItem: { definition: { name: "Test Item", grantedModifiers: [], isConsumable: false, canEquip: true, canAttune: false } },
  document: { name: "Test Item", effects: [], flags: {} },
  type: "item",
  isCompendiumItem: true,
});

const change = (generator: any, key: string) => generator.effect.system.changes.find((c: any) => c.key === key);

describe("EffectGenerator custom traits", () => {
  it("adds a custom language after a separator", () => {
    const generator = buildGenerator();
    generator.proficiencyFinder = { getLanguagesFromModifiers: () => ({ value: [], custom: "Test Cant" }) };
    generator._addLanguages();
    expect(change(generator, "system.traits.languages.custom")).toMatchObject({ value: ";Test Cant" });
  });

  it("adds custom weapon and armor proficiencies after a separator", () => {
    const generator = buildGenerator();
    generator._addSkillProficiencies = () => undefined;
    generator.proficiencyFinder = {
      getToolProficiencies: () => ({}),
      getWeaponProficiencies: () => ({ value: [], custom: "Test Blade" }),
      getArmorProficiencies: () => ({ value: [], custom: "Test Plate" }),
    };
    generator._addProficiencies();
    expect(change(generator, "system.traits.weaponProf.custom")).toMatchObject({ value: ";Test Blade" });
    expect(change(generator, "system.traits.armorProf.custom")).toMatchObject({ value: ";Test Plate" });
  });
});
