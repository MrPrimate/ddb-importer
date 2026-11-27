// @vitest-environment jsdom
import DDBCompanion2024 from "../../../src/parser/companions/DDBCompanion2024";
import DDBCompanion2014 from "../../../src/parser/companions/DDBCompanion2014";
import DDBCompanionFactory from "../../../src/parser/companions/DDBCompanionFactory";

// The 2024 stat block format puts damage and condition immunities on a single
// "Immunities" line, so the parser has to sort them itself.
function makeCompanion(immunities: string, options: Record<string, any> = {}) {
  const block = `<div><p><strong>Immunities</strong> ${immunities}</p></div>`;
  const companion = new DDBCompanion2024(block as unknown as HTMLElement, options);
  (companion as any).npc = {
    name: "Test Companion",
    system: { traits: {} },
  };
  return companion;
}

async function parseImmunities(immunities: string, options: Record<string, any> = {}) {
  const companion = makeCompanion(immunities, options);
  await (companion as any)._generate();
  return (companion as any).npc.system.traits;
}

describe("DDBCompanion2024 immunities", () => {

  it("sorts capitalised damage types into damage immunities, not custom conditions", async () => {
    // Renanimated Companion: DDB writes the damage types capitalised
    const traits = await parseImmunities("Lightning, Poison; Exhaustion, Poisoned");

    expect(traits.di.value).toEqual(expect.arrayContaining(["lightning", "poison"]));
    expect(traits.di.custom).toBe("");
    expect(traits.ci.value).toEqual(expect.arrayContaining(["exhaustion", "poisoned"]));
    expect(traits.ci.custom).toBe("");
  });

  it("sorts lowercase damage types into damage immunities", async () => {
    const traits = await parseImmunities("necrotic, poison; charmed, frightened");

    expect(traits.di.value).toEqual(expect.arrayContaining(["necrotic", "poison"]));
    expect(traits.di.custom).toBe("");
    expect(traits.ci.value).toEqual(expect.arrayContaining(["charmed", "frightened"]));
    expect(traits.ci.custom).toBe("");
  });

  it("keeps unknown entries as custom condition immunities", async () => {
    const traits = await parseImmunities("Poison; Rugpulling");

    expect(traits.di.value).toEqual(["poison"]);
    expect(traits.ci.value).toEqual([]);
    expect(traits.ci.custom).toBe("Rugpulling");
  });

  it("filters subtype gated damage immunities on a capitalised line", async () => {
    const traits = await parseImmunities("Poison; Fire (Fire only)", { subType: "Fire" });

    expect(traits.di.value).toEqual(expect.arrayContaining(["poison", "fire"]));
  });

  it("drops subtype gated damage immunities for other subtypes", async () => {
    const traits = await parseImmunities("Poison; Fire (Fire only)", { subType: "Water" });

    expect(traits.di.value).toEqual(["poison"]);
    expect(traits.di.value).not.toContain("fire");
  });

});

// Hit dice that scale with a class or spell level: dnd5e reads the die from the HP formula and the
// summon activity's hd bonus adds the count, so the formula carries the die with no dice of its own.
function hitDiceFor(hpString: string) {
  const companion = new DDBCompanion2024("<div></div>" as unknown as HTMLElement, {});
  (companion as any).npc = { name: "Test Companion", system: { attributes: { hp: {} } } };
  (companion as any)._handleHitPoints(hpString);
  (companion as any)._handleHitDice(hpString);
  return {
    formula: (companion as any).npc.system.attributes.hp.formula,
    hd: (companion as any).summons.bonuses.hd,
  };
}

describe("DDBCompanion hit dice", () => {

  it("scales a vestige's d6s with the warlock level", () => {
    // Vestige Companion: DDB capitalises the class
    expect(hitDiceFor("4 + four times your Warlock level (the vestige has a number of Hit Dice [d6s] equal to your Warlock level)"))
      .toEqual({ formula: "0d6 + 4", hd: "@classes.warlock.levels" });
  });

  it("reads a two digit die", () => {
    expect(hitDiceFor("5 + five times your ranger level (the beast has a number of Hit Dice [d10s] equal to your ranger level)"))
      .toEqual({ formula: "0d10 + 5", hd: "@classes.ranger.levels" });
  });

  it("slugs a multi-word class", () => {
    expect(hitDiceFor("5 + your Blood Hunter level (the creature has a number of Hit Dice [d8s] equal to your Blood Hunter level)").hd)
      .toBe("@classes.blood-hunter.levels");
  });

  it.each([
    "40 + 10 for each spell level above 5th (the spirit has a number of Hit Dice [d10s] equal to the spell’s level)",
    "40 + 10 for each spell level above 5th (the spirit has a number of Hit Dice [d10s] equal to the spell's level)",
    "40 + 10 for each spell level above 5th (the spirit has a number of Hit Dice [d10s] equal to the level of the spell)",
  ])("scales with the spell level: %s", (hpString) => {
    expect(hitDiceFor(hpString)).toEqual({ formula: "0d10 + 40", hd: "@item.level" });
  });

  it("leaves a companion without scaling hit dice alone", () => {
    expect(hitDiceFor("30 + 10 for each spell level above 3rd")).toEqual({ formula: undefined, hd: "" });
  });

});

describe("DDBCompanionMixin.PROFICIENCY_BOND", () => {
  it.each([
    "Bond. Add your Proficiency Bonus to any ability check or saving throw the widget makes.",
    "Bond. Add your Proficiency Bonus to any ability check, attack roll, or saving throw the clockwork hound makes.",
    "Bond. Add your proficiency bonus to any ability check or saving throw that the sprite makes.",
  ])("matches %s", (text) => {
    expect(DDBCompanion2024.PROFICIENCY_BOND.test(text)).toBe(true);
  });

  it.each([
    "Add your Proficiency Bonus to any ability check you make that uses the widget.",
    "Add your Proficiency Bonus to Wisdom saving throws for the duration.",
  ])("does not match %s", (text) => {
    expect(DDBCompanion2024.PROFICIENCY_BOND.test(text)).toBe(false);
  });
});

// The info line under the title gives size, type and alignment; newer blocks put the title in
// an h3 and list several types for a form to choose from.
describe("DDBCompanion2024 info line", () => {
  const infoFor = async (title: string, info: string, options: Record<string, any> = {}) => {
    const block = `<div class="stat-block">${title}<p>${info}</p></div>`;
    const companion = new DDBCompanion2024(block as unknown as HTMLElement, options);
    (companion as any).npc = {
      name: "Test Companion",
      prototypeToken: { texture: {} },
      system: { traits: {}, details: { type: {} }, attributes: {}, abilities: {}, skills: {} },
    };
    await (companion as any)._generate();
    const system = (companion as any).npc.system;
    return { size: system.traits.size, type: system.details.type.value, alignment: system.details.alignment };
  };

  it("reads an h3 titled block", async () => {
    expect(await infoFor(`<h3 class="compendium-hr">Test Vestige</h3>`, "Small Celestial, Fiend, or Undead; Neutral"))
      .toEqual({ size: "sm", type: "celestial", alignment: "Neutral" });
  });

  it("gives a form named for a listed type that type", async () => {
    const result = await infoFor(`<h3 class="compendium-hr">Test Vestige</h3>`, "Small Celestial, Fiend, or Undead; Neutral", { subType: "Fiend" });
    expect(result.type).toBe("fiend");
  });

  it("keeps the first type for forms that are not creature types", async () => {
    const result = await infoFor(`<h4>Test Familiar</h4>`, "Medium Celestial, Fey, or Fiend (Your Choice) Neutral", { subType: "Brute" });
    expect(result).toEqual({ size: "med", type: "celestial", alignment: "Neutral" });
  });

  it("reads a comma separated alignment", async () => {
    expect((await infoFor(`<h4>Test Spirit</h4>`, "Small Beast, Chaotic Good")).alignment).toBe("Chaotic Good");
    expect((await infoFor(`<h4>Test Spirit</h4>`, "Medium Undead (Amalgamation), your Alignment")).alignment).toBe("your Alignment");
  });
});

// "+ the spell's level" damage: the summon's attack and save damage bonuses each come from a feature
// of their own kind that names the spell's level.
describe("DDBCompanion2024 spell level damage bonuses", () => {
  const feature = (text: string, types: string[], levelBonus = false) => ({
    name: "Feature",
    system: {
      description: { value: `<p>${text}</p>` },
      activities: Object.fromEntries(types.map((type, i) => [`act${i}`, { type }])),
    },
    flags: { ddbimporter: { levelBonus } },
  });

  function bonusesFor(features: any[]) {
    const companion = new DDBCompanion2024("<div></div>" as unknown as HTMLElement, {});
    for (const f of features) (companion as any)._applyLevelDamageBonus(f);
    const { attackDamage, saveDamage } = (companion as any).summons.bonuses;
    return { attackDamage, saveDamage };
  }

  it("raises attacks but not a save printed without the spell's level", () => {
    expect(bonusesFor([
      feature("Hit: 1d8 + 2 + the spell's level Slashing damage.", ["attack"], true),
      feature("Dexterity Saving Throw: DC equals your spell save DC. Failure: 2d6 Cold damage.", ["save"]),
    ])).toEqual({ attackDamage: "@item.level", saveDamage: "" });
  });

  it("raises a save whose own text adds this spell's level", () => {
    expect(bonusesFor([
      feature("Constitution Saving Throw: DC equals your spell save DC. Failure: 2d4 plus this spell’s level Acid damage.", ["save"]),
    ])).toEqual({ attackDamage: "", saveDamage: "@item.level" });
  });

  it("does not read a count of half the spell's level as damage", () => {
    expect(bonusesFor([
      feature("Dexterity Saving Throw: DC equals your spell save DC, a number of creatures equal to half the spell's level. Failure: 2d6 Fire damage.", ["save"]),
    ])).toEqual({ attackDamage: "", saveDamage: "" });
  });

  it("applies the same rule to 2014 companions", () => {
    const companion = new DDBCompanion2014(document.createElement("div"), {});
    (companion as any)._applyLevelDamageBonus(feature("Hit: 1d8 + 3 + the spell's level piercing damage.", ["attack"], true));
    (companion as any)._applyLevelDamageBonus(feature("Each creature must succeed on a Wisdom saving throw or take 2d6 psychic damage.", ["save"]));
    const { attackDamage, saveDamage } = (companion as any).summons.bonuses;
    expect({ attackDamage, saveDamage }).toEqual({ attackDamage: "@item.level", saveDamage: "" });
  });

  it("ignores a feature with neither an attack nor a save", () => {
    expect(bonusesFor([feature("It makes a number of attacks equal to half the spell's level.", ["utility"])]))
      .toEqual({ attackDamage: "", saveDamage: "" });
  });

  it("adds the summon's cast level to a plain damage activity, which has no summon bonus", () => {
    const squeeze = feature("The spirit squeezes a creature it holds for 1d6 + the spell's level Bludgeoning damage.", ["damage"]);
    (squeeze.system.activities.act0 as any).damage = { parts: [{ number: 1, denomination: 6, bonus: "" }] };
    expect(bonusesFor([squeeze])).toEqual({ attackDamage: "", saveDamage: "" });
    expect((squeeze.system.activities.act0 as any).damage.parts[0].bonus).toBe("@flags.dnd5e.summon.level");
    const unscaled = feature("The spirit squeezes a creature it holds for 1d6 Bludgeoning damage.", ["damage"]);
    (unscaled.system.activities.act0 as any).damage = { parts: [{ number: 1, denomination: 6, bonus: "" }] };
    bonusesFor([unscaled]);
    expect((unscaled.system.activities.act0 as any).damage.parts[0].bonus).toBe("");
  });
});

// Some blocks have no heading tag: the title is a bold paragraph and the sections are plain
// paragraphs ("TRAITS", "ACTIONS") styled only by font size.
describe("DDBCompanion2024 blocks without heading tags", () => {
  const BLOCK = `<div class="stat-block">`
    + `<p><strong><span style="font-size: 18px;"><span style="font-size: 24px;">Test Serpent</span> </span></strong></p>`
    + `<p><strong><em>Huge Monstrosity, Neutral</em></strong></p>`
    + `<p><strong>AC </strong>12 + the spell’s level<br /><strong> HP </strong>60 + 10 for each spell slot level above 6th<br /><strong> Speed </strong>10 ft.; Swim 40 ft.</p>`
    + `<p><strong>&nbsp;</strong></p>`
    + `<p><span style="font-size: 18px;">TRAITS</span></p>`
    + `<p><strong><em>Gills.</em></strong> The serpent breathes water.</p>`
    + `<p><span style="font-size: 18px;">ACTIONS</span></p>`
    + `<p><em><strong>Bite.</strong></em> Melee Attack Roll: Bonus equals your spell attack modifier, reach 5 ft.</p>`
    + `<p><strong><em>Hiss.</em></strong> The serpent hisses.</p>`
    + `</div>`;
  const element = () => {
    const doc = new DOMParser().parseFromString(BLOCK, "text/html");
    return doc.querySelector("div.stat-block") as HTMLElement;
  };

  it("takes the bold first paragraph as the title", () => {
    expect(DDBCompanion2024.boldTitle(element())?.textContent.trim()).toBe("Test Serpent");
    expect(DDBCompanionFactory.blockName(element(), false)).toBe("Test Serpent");
  });

  it("does not take a labelled first paragraph as the title", () => {
    const doc = new DOMParser().parseFromString(`<div><p><strong>AC</strong> 12</p></div>`, "text/html");
    expect(DDBCompanion2024.boldTitle(doc.querySelector("div") as HTMLElement)).toBeNull();
  });

  it("tells plain section names from features", () => {
    const doc = new DOMParser().parseFromString(
      `<div><p><span>TRAITS</span></p><p class="monster-header">Actions</p><p><strong>Actions</strong></p><p>Actions are taken in turn.</p></div>`,
      "text/html",
    );
    expect(Array.from(doc.querySelectorAll("p")).map((p) => DDBCompanion2024.isSectionHeader(p))).toEqual([true, true, false, false]);
  });

  it("reads the info line and splits the features by section", async () => {
    const sections: [string, string][] = [];
    class Probe extends DDBCompanion2024 {
      override async _processFeatureElement(html: string, featType: TDDBMonsterActionType) {
        sections.push([featType, html]);
      }
    }
    const companion = new Probe(element(), {});
    (companion as any).npc = {
      name: "Test Serpent",
      prototypeToken: { texture: {} },
      system: { traits: {}, details: { type: {} }, attributes: { hp: {}, movement: {} }, abilities: {}, skills: {} },
    };
    await (companion as any)._generate();
    const system = (companion as any).npc.system;
    expect({ size: system.traits.size, type: system.details.type.value }).toEqual({ size: "huge", type: "monstrosity" });
    expect(sections.map(([type]) => type)).toEqual(["special", "action"]);
    expect(sections[0][1]).toContain("Gills.");
    expect(sections[1][1]).toContain("Bite.");
    expect(sections[1][1]).toContain("Hiss.");
    expect(sections[1][1]).not.toContain("Gills.");
    expect((companion as any).summons.bonuses).toMatchObject({ ac: "@item.level", hp: "10 * (@item.level - 6)" });
  });
});
