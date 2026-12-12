import Chef from "../../../src/parser/enrichers/feat/Chef";
import ForcefulPresenceAwe from "../../../src/parser/enrichers/feat/ForcefulPresenceAwe";
import * as FeatEnrichers from "../../../src/parser/enrichers/feat/_module";
import * as SpellEnrichers from "../../../src/parser/enrichers/spell/_module";
import { matchFields } from "../../../src/parser/character/infusions";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { withSystemVersion } from "../../_fixtures/systemVersion";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

describe("Sentinel Halted", () => {
  it.each([false, true])("halts all movement modes until turn end (2014: %s)", (is2014) => {
    const enricher = makeEnricherData(FeatEnrichers.Sentinel, { name: "Sentinel", is2014 });
    expect(enricher.useDefaultAdditionalActivities).toBe(true);
    expect(enricher.addToDefaultAdditionalActivities).toBe(true);
    expect(enricher.effects).toEqual([expect.objectContaining({
      name: "Halted",
      activityMatch: "Sentinel Attack",
      changes: [{ key: "system.attributes.movement.multiplier", type: "multiply", value: "0", priority: 20 }],
      options: { expiry: "turnEnd" },
    })]);
    expect(enricher.effects[0].data).toBeUndefined();
  });
});

describe("Chef activity snippets", () => {
  it("points Eat Treat at the section that describes it", () => {
    const enricher = makeEnricherData(Chef);
    const activities = enricher.additionalActivities;

    // "Create Bolstering Treats" contains the DDB label, so it resolves on its own name;
    // "Eat Treat" has no textual relation to it and has to be told.
    expect(activities.map((a: any) => a.init.name)).toEqual(["Create Bolstering Treats", "Eat Treat"]);
    expect(activities[0].overrides).toBeUndefined();
    expect(activities[1].overrides?.useActivitySnippet).toEqual({ section: "Bolstering Treats" });
  });
});

/**
 * These two used to emit nothing without midi-QOL or AC5e. dnd5e 6.0 rule changes carry the
 * scope in a condition evaluated against the roll being made, so the advantage now lands with
 * no modules installed. The audit worksheets cannot see change data, so pin it here.
 */
describe("advantage scoped by a change condition", () => {
  it("gates Awe on the three Charisma skills", () => {
    const effect = makeEnricherData(ForcefulPresenceAwe).effects[0];
    const changes = effect.changes ?? [];
    expect(effect.midiChanges).toBeUndefined();
    expect(effect.ac5eChanges).toBeUndefined();
    expect(changes).toEqual([
      expect.objectContaining({ key: "check", value: "1", type: "dnd5e.advantage" }),
    ]);
    expect(JSON.parse(String(changes[0].conditions))).toEqual({
      k: "roll.skill", o: "in", v: ["itm", "prf", "per"],
    });
  });

  it("gates Auspex on the two abilities, for checks and saves alike", () => {
    const changes = makeEnricherData(FeatEnrichers.GreaterDisciplineAuspex).effects[0].changes ?? [];
    expect(changes.map((c) => c.key)).toEqual(["check", "save"]);
    for (const change of changes) {
      expect(change).toMatchObject({ value: "1", type: "dnd5e.advantage" });
      expect(JSON.parse(String(change.conditions))).toEqual({ k: "roll.ability", o: "in", v: ["int", "wis"] });
    }
  });
});

describe("Kindred feat consumption targets", () => {
  const CONSUMERS = [
    ["AlacrityBurstOfSpeed", FeatEnrichers.AlacrityBurstOfSpeed],
    ["DaywalkerEndureRadiance", FeatEnrichers.DaywalkerEndureRadiance],
    ["FeralWhispersCallOfTheWild", FeatEnrichers.FeralWhispersCallOfTheWild],
    ["GreaterDisciplineAuspex", FeatEnrichers.GreaterDisciplineAuspex],
    ["GreaterDisciplineCelerity", FeatEnrichers.GreaterDisciplineCelerity],
    ["GreaterDisciplinePotence", FeatEnrichers.GreaterDisciplinePotence],
    ["GreaterDisciplineProtean", FeatEnrichers.GreaterDisciplineProtean],
    ["SuperiorDisciplineCelerity", FeatEnrichers.SuperiorDisciplineCelerity],
    ["SuperiorDisciplineObfuscate", FeatEnrichers.SuperiorDisciplineObfuscate],
    ["SuperiorDisciplinePotence", FeatEnrichers.SuperiorDisciplinePotence],
    ["SupremeDisciplineAuspex", FeatEnrichers.SupremeDisciplineAuspex],
    ["SupremeDisciplineCelerity", FeatEnrichers.SupremeDisciplineCelerity],
    ["SupremeDisciplineFortitude", FeatEnrichers.SupremeDisciplineFortitude],
    ["SupremeDisciplineOblivion", FeatEnrichers.SupremeDisciplineOblivion],
    ["SupremeDisciplinePotence", FeatEnrichers.SupremeDisciplinePotence],
  ] as const;

  it.each(CONSUMERS)("%s uses the portable Blood Potency identifier", (_name, Enricher) => {
    expect(makeEnricherData(Enricher).activity.itemConsumeTargetName).toBe("feat:blood-potency");
  });
});

describe("War Caster", () => {
  it("adds the opportunity-spell reaction and leaves the concentration advantage to the generator", () => {
    const e = makeEnricherData(FeatEnrichers.WarCaster);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Opportunity Spell", activationType: "reaction" });
    // the DDB modifier's "maintain your concentration" restriction resolves through
    // RestrictionRules to attributes.concentration.roll.mode; a second copy here doubled it
    expect(e.effects).toEqual([]);
    expect(e.override).toMatchObject({ midiManualReaction: true });
  });
});

describe("native expiry owns the duration (no raw data.duration shadow)", () => {
  it("Dragonscarred Fearsome Power frightens until the end of the feat user's next turn", () => {
    const [frightened] = makeEnricherData(FeatEnrichers.Dragonscarred).effects;
    expect(frightened).toMatchObject({ name: "Frightened", activityMatch: "Fearsome Power", statuses: ["Frightened"] });
    expect(frightened.options).toEqual({ expiry: "sourceEnd" });
    expect(frightened.data).toBeUndefined();
  });
});

/**
 * dnd5e's off-hand damage roll drops a positive `@mod`; the 2024 feat restores it for a Light
 * crossbow. The rule is scoped by a change condition on the roll; the crossbow base items stand in
 * for "crossbow" since no such property exists, and Light narrows it to the hand crossbow.
 */
describe("Crossbow Expert Light crossbow extra attack", () => {
  it("adds the modifier back on an off-hand crossbow attack (2024)", () => {
    const effects = makeEnricherData(FeatEnrichers.CrossbowExpert).effects;
    expect(effects.map((e) => e.midiOnly ?? false)).toEqual([true, false]);
    const changes = effects[1].changes ?? [];
    expect(changes).toEqual([
      expect.objectContaining({ key: "damage", value: "@abilities.dex.mod", type: "dnd5e.bonus" }),
    ]);
    expect(JSON.parse(String(changes[0].conditions))).toEqual([
      { k: "roll.attack.mode", o: "in", v: ["offhand"] },
      { k: "item.type.baseItem", o: "in", v: ["handcrossbow", "heavycrossbow", "lightcrossbow"] },
      { k: "item.properties", o: "has", v: "lgt" },
      { k: "abilities.dex.mod", o: "gte", v: 1 },
    ]);
  });

  it("emits only the midi nearby-foes flag for the 2014 feat", () => {
    const effects = makeEnricherData(FeatEnrichers.CrossbowExpert, { is2014: true }).effects;
    expect(effects).toHaveLength(1);
    expect(effects[0].midiOnly).toBe(true);
  });
});

/**
 * 2024 Great Weapon Master adds the proficiency bonus to Heavy weapon hits. The rolled weapon's
 * properties are visible to the rule under `item`, so the feat's transfer effect carries a
 * damage rule; the Damage activity stays as the manual fallback.
 */
describe("Great Weapon Master heavy weapon mastery", () => {
  it("adds proficiency to Heavy weapon attack damage through a rule (2024)", () => {
    const effects = makeEnricherData(FeatEnrichers.GreatWeaponMaster).effects;
    expect(effects).toHaveLength(1);
    expect(effects[0].options).toMatchObject({ transfer: true });
    const changes = effects[0].changes ?? [];
    expect(changes).toEqual([
      expect.objectContaining({ key: "damage", value: "@prof", type: "dnd5e.bonus" }),
    ]);
    expect(JSON.parse(String(changes[0].conditions))).toEqual([
      { k: "roll.attack.classification", o: "exact", v: "weapon" },
      { k: "item.properties", o: "has", v: "hvy" },
    ]);
  });

  it("keeps the 2014 trade as a disabled toggle, as attack and damage rules", () => {
    const effects = makeEnricherData(FeatEnrichers.GreatWeaponMaster, { is2014: true }).effects;
    expect(effects).toHaveLength(1);
    expect(effects[0].options).toMatchObject({ transfer: true, disabled: true });
    expect((effects[0].changes ?? []).map((c) => [c.key, c.type, c.value])).toEqual([
      ["attack", "dnd5e.bonus", "-5"],
      ["damage", "dnd5e.bonus", "10"],
    ]);
  });
});

/**
 * These hints used to name DDB actions the character does not carry (wrong bucket, or a
 * 2024-only action on a 2014 build), which the audit reports as "No <action> feat action
 * found". The character audit only sees the warning, so the hint shapes are pinned here.
 */
describe("feat action hints match what DDB ships", () => {
  it("reads Energy Redirection from the feat bucket and rolls 2d12 + Con", () => {
    const boon = makeEnricherData(FeatEnrichers.BoonOfEnergyResistance);
    expect(boon.additionalActivities).toEqual([{ action: { name: "Energy Redirection", type: "feat" } }]);
    const redirect: any = makeEnricherData(FeatEnrichers.EnergyRedirection).activity;
    expect(redirect.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 12, bonus: "@abilities.con.mod" });
    expect(redirect.data.save).toMatchObject({ ability: ["dex"], dc: { calculation: "con" } });
  });

  describe("Telekinetic builds Shove itself", () => {
    // DDB generates the "Telekinetic Shove" action only once the feat's ability is chosen
    it("keys the DC off the chosen ability", () => {
      const e: any = makeEnricherData(FeatEnrichers.Telekinetic, { ddbParser: { _chosen: [{ label: "Wisdom" }] } });
      expect(e.activity).toEqual({ type: "none" });
      expect(e.additionalActivities.some((a: any) => a.action)).toBe(false);
      const [shove] = e.additionalActivities;
      expect(shove.init).toEqual({ name: "Shove", type: "save" });
      expect(shove.build.saveOverride).toEqual({ ability: ["str"], dc: { calculation: "wis", formula: "" } });
      expect(shove.build.rangeOverride).toEqual({ units: "ft", value: "30" });
      expect(shove.build.targetOverride.affects).toMatchObject({ count: "1", type: "creature" });
      expect(shove.overrides).toMatchObject({ activationType: "bonus", overrideActivation: true });
    });

    it.each([
      ["with no choice recorded", { _chosen: [] }],
      ["for the muncher, ignoring any recorded choice", { isMuncher: true, _chosen: [{ label: "Charisma" }] }],
    ])("builds one Shove per ability %s", (_label, ddbParser) => {
      const e: any = makeEnricherData(FeatEnrichers.Telekinetic, { ddbParser });
      expect(e.additionalActivities.map((a: any) => a.init.name))
        .toEqual(["Shove (Intelligence)", "Shove (Wisdom)", "Shove (Charisma)"]);
      expect(e.additionalActivities.map((a: any) => a.build.saveOverride.dc.calculation)).toEqual(["int", "wis", "cha"]);
    });
  });

  describe("Mythal Touched rolls the ward and keeps the table's saves beside it", () => {
    it("builds the reaction roll and one save for a recorded pick", () => {
      const e: any = makeEnricherData(FeatEnrichers.MythalTouched, { ddbParser: { _chosen: [{ label: "Wisdom" }] } });
      expect(e.activity).toMatchObject({ name: "Mythal Ward", activationType: "reaction", addItemConsume: true });
      expect(e.activity.data.roll.formula).toBe("1d20");
      const [save] = e.additionalActivities;
      expect(e.additionalActivities).toHaveLength(1);
      expect(save.init).toEqual({ name: "Mythal Ward Save", type: "save" });
      // the table calls for Dexterity or Constitution; the pick only sets the DC
      expect(save.build.saveOverride).toEqual({ ability: ["dex", "con"], dc: { calculation: "wis", formula: "" } });
      expect(save.overrides).toMatchObject({ noConsumeTargets: true });
    });

    it("builds one save per ability without a pick", () => {
      const e: any = makeEnricherData(FeatEnrichers.MythalTouched, { ddbParser: { isMuncher: true } });
      expect(e.additionalActivities.map((a: any) => a.init.name))
        .toEqual(["Mythal Ward Save (Intelligence)", "Mythal Ward Save (Wisdom)", "Mythal Ward Save (Charisma)"]);
    });
  });

  it("Durable asks for Speedy Recovery only on 2024 builds", () => {
    expect(makeEnricherData(FeatEnrichers.Durable, { is2014: true }).additionalActivities).toEqual([]);
    expect(makeEnricherData(FeatEnrichers.Durable).additionalActivities)
      .toEqual([{ action: { name: "Speedy Recovery", type: "feat" } }]);
  });

  describe("Inspiring Leader builds Bolstering Performance itself", () => {
    it("builds the 2014 ten-minute speech: level plus Charisma temp HP for six allies", () => {
      const [speech]: any[] = makeEnricherData(FeatEnrichers.InspiringLeader, { is2014: true }).additionalActivities;
      expect(speech.init).toEqual({ name: "Inspiring Speech", type: "heal" });
      expect(speech.build.activationOverride).toMatchObject({ type: "minute", value: 10 });
      expect(speech.build.healingPart.custom.formula).toBe("@details.level + @abilities.cha.mod");
      expect(speech.build.targetOverride.affects).toMatchObject({ count: "6", type: "ally" });
    });

    it("builds both ability variants for the muncher, ignoring any recorded choice", () => {
      const hints: any[] = makeEnricherData(FeatEnrichers.InspiringLeader, {
        ddbParser: { isMuncher: true, _chosen: [{ label: "Wisdom" }] },
      }).additionalActivities;
      expect(hints.some((a) => a.action)).toBe(false);
      // both heals first, then a long rest forward to each (the pair keeps its index-based ids)
      expect(hints.map((a) => a.init.name)).toEqual([
        "Bolstering Performance: Temp HP (Wisdom)",
        "Bolstering Performance: Temp HP (Charisma)",
        "Bolstering Performance: Temp HP (Wisdom) (Long Rest)",
        "Bolstering Performance: Temp HP (Charisma) (Long Rest)",
      ]);
      const heals = hints.filter((a) => a.init.type === "heal");
      expect(heals.map((a) => a.build.healingPart.custom.formula))
        .toEqual(["@details.level + @abilities.wis.mod", "@details.level + @abilities.cha.mod"]);
      expect(hints.slice(2).map((a) => a.overrides.data.activity.id)).toEqual(heals.map((a) => a.overrides.id));
      expect(hints[2].overrides.activationType).toBe("longRest");
      expect(hints[0].build.healingPart.types).toEqual(["temphp"]);
      // the official style: a Short Rest activation, so the temp HP shows on the rest card
      expect(hints[0].build.activationOverride.type).toBe("shortRest");
      expect(hints[0].build.targetOverride.affects).toMatchObject({ count: "6", type: "ally" });
    });

    // DDB records the feat's ability pick as a "Wisdom" / "Charisma" choice label
    it("builds only the chosen ability's variant on a character import", () => {
      const hints: any[] = makeEnricherData(FeatEnrichers.InspiringLeader, {
        ddbParser: { isMuncher: false, _chosen: [{ label: "Charisma" }] },
      }).additionalActivities;
      expect(hints.map((a) => a.init.name))
        .toEqual(["Bolstering Performance: Temp HP", "Bolstering Performance: Temp HP (Long Rest)"]);
      expect(hints[0].build.healingPart.custom.formula).toBe("@details.level + @abilities.cha.mod");
    });

    it("falls back to both variants when the character has not picked an ability yet", () => {
      const hints: any[] = makeEnricherData(FeatEnrichers.InspiringLeader, {
        ddbParser: { isMuncher: false, _chosen: [] },
      }).additionalActivities;
      expect(hints.filter((a) => a.init.type === "heal").map((a) => a.build.healingPart.custom.formula))
        .toEqual(["@details.level + @abilities.wis.mod", "@details.level + @abilities.cha.mod"]);
    });
  });
});

describe("DefensiveDuelist expiry by ruleset (dnd5e #7434)", () => {
  it("2014: the bonus covers that attack only, so the current turn is the ceiling and DAE ends it on the attack", () => {
    const [effect] = makeEnricherData(FeatEnrichers.DefensiveDuelist, { is2014: true, isAction: true }).effects;
    expect(effect.options?.expiry).toBe("turnEnd");
    expect(effect.daeSpecialDurations).toEqual(["isAttacked"]);
  });

  // the 2014 reaction is DDB's same-named action, which merges into the feat with its own copy
  it("2014: the feat builds no effect of its own on a character import, only its action does", () => {
    expect(makeEnricherData(FeatEnrichers.DefensiveDuelist, { is2014: true, ddbParser: { isMuncher: false } }).effects)
      .toEqual([]);
    expect(makeEnricherData(FeatEnrichers.DefensiveDuelist, { is2014: true, ddbParser: { isMuncher: true } }).effects)
      .toHaveLength(1);
  });

  it("2024: the bonus lasts until the start of your next turn", () => {
    const [effect] = makeEnricherData(FeatEnrichers.DefensiveDuelist, { is2014: false }).effects;
    expect(effect.options?.expiry).toBe("sourceStart");
    expect(effect.daeSpecialDurations).toEqual([]);
  });
});

describe("Squire of Solamnia Precise Strike", () => {
  it("carries the weapon attack advantage on the core mode keys under the midi 1Attack duration", () => {
    const [effect] = makeEnricherData(FeatEnrichers.SquireOfSolamniaPreciseStrike).effects;
    expect(effect.midiOnly).toBe(true);
    expect(effect.daeSpecialDurations).toEqual(["1Attack"]);
    expect(effect.changes).toEqual([
      { key: "system.rolls.attack.mwak.mode", value: "1", type: "add", priority: 20 },
      { key: "system.rolls.attack.rwak.mode", value: "1", type: "add", priority: 20 },
    ]);
    expect(effect.midiChanges).toBeUndefined();
  });
});

/**
 * The Blood Potency pool maximum is the bare Kindred scale, so these feats raise the scale value
 * itself. A scale value is a plain number, changed before ability modifiers exist.
 */
describe("Kindred Blood Point maximum feats", () => {
  const SCALE_KEY = "system.scale.kindred.blood-points.value";

  it("adds Boon of Generations' flat 5 to the scale value", () => {
    const effect = makeEnricherData(FeatEnrichers.BoonOfGenerations).effects[0];
    expect(effect.options).toEqual({ transfer: true });
    expect(effect.changes).toEqual([{ key: SCALE_KEY, value: "5", type: "add", priority: 20 }]);
  });

  it.each([
    [3, "3"],
    // minimum 1
    [0, "1"],
    [-1, "1"],
  ])("writes a Constitution modifier of %i into Vitae Concentration as %s", (mod, value) => {
    const enricher = makeEnricherData(FeatEnrichers.VitaeConcentration, {
      ddbParser: { ddbCharacter: { abilities: { withEffects: { con: { mod } } } } },
    });
    // a literal: "@abilities.con.mod" and max() both cast to 0 on a numeric scale value
    expect(enricher.effects[0].changes).toEqual([{ key: SCALE_KEY, value, type: "add", priority: 20 }]);
  });

  it.each([
    ["BoonOfGenerations", FeatEnrichers.BoonOfGenerations],
    ["VitaeConcentration", FeatEnrichers.VitaeConcentration],
  ] as const)("%s clears the limited use DDB hangs the increase on", (_name, Enricher) => {
    expect(makeEnricherData(Enricher).override.uses).toEqual({ spent: null, max: null, recovery: [] });
  });

  it("falls back to the minimum of 1 for a compendium build with no character", () => {
    expect(makeEnricherData(FeatEnrichers.VitaeConcentration).effects[0].changes?.[0].value).toBe("1");
  });
});

/**
 * Arcana Unleashed familiar feats. Each builds its own Find Familiar summons (the feats require
 * Familiar Friend, so every one carries Fortified Familiar's HP bonus), and each imbued summon
 * links one resistance effect that dnd5e applies to the summoned familiar. The imbuing feats also
 * carry the official enchant, which copies rider summons onto the Find Familiar spell.
 */
describe("Arcana Unleashed familiar feats", () => {
  const title = (t: string) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`;

  it("Familiar Friend summons from the free use, a level-scaling slot or a ritual", () => {
    const enricher = makeEnricherData(FeatEnrichers.FamiliarFriend, { name: "Familiar Friend (Intelligence)" });
    expect(enricher.identifier).toBe("familiar-friend");
    const [free, slot, ritual, helpful, fortified] = enricher.additionalActivities;
    expect(free.id).toBe("famFriendFree000");
    expect(free.overrides).toMatchObject({
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeTargetName: undefined,
      addSpellSlotConsume: false,
      data: { bonuses: { hp: "2 * @details.level" } },
    });
    expect(slot.overrides).toMatchObject({
      addItemConsume: false,
      addSpellSlotConsume: true,
      spellSlotConsumeTarget: "1",
      addSpellSlotScalingMode: "level",
      addConsumptionScalingMax: "9",
      data: { bonuses: { hp: "2 * @details.level" } },
    });
    expect(ritual.init?.name).toBe("Find Familiar (Ritual)");
    expect(ritual.build?.activationOverride).toMatchObject({ type: "minute", value: 70 });
    expect(ritual.overrides).toMatchObject({ noConsumeTargets: true, addItemConsume: false, addSpellSlotConsume: false });
    expect(helpful.init?.name).toBe("Helpful Friend");
    expect(fortified.init).toMatchObject({ name: "Fortified Familiar", type: "enchant" });
    expect(fortified.overrides?.data).toMatchObject({ restrictions: { type: "spell" } });
    expect(enricher.effects).toEqual([expect.objectContaining({
      type: "enchant",
      activityMatch: "Fortified Familiar",
      changes: [expect.objectContaining({ key: "activities[summon].bonuses.hp", value: "2 * @details.level" })],
    })]);
  });

  it.each([
    [FeatEnrichers.OtherworldlyFamiliar, "Otherworldly Familiar", "Otherworldly", "Otherworldly Power", ["necrotic", "poison", "psychic", "radiant", "thunder"]],
    [FeatEnrichers.ElementalFamiliar, "Elemental Familiar (Wisdom)", "Elemental", "Elemental Energy", ["acid", "cold", "fire", "lightning", "thunder"]],
  ])("%#: imbued summons per damage type, a rider copy of each and the enchant", (Enricher, name, prefix, enchantName, types) => {
    const enricher = makeEnricherData(Enricher as typeof FeatEnrichers.ElementalFamiliar, { name });
    const activities = enricher.additionalActivities;
    const summons = activities.filter((a: any) => a.init.type === "summon");
    const usable = summons.filter((a: any) => a.overrides?.addItemConsume);
    const riders = summons.filter((a: any) => !a.overrides?.addItemConsume);
    const names = types.map((t) => `${prefix} ${title(t)} Familiar`);

    expect(usable.map((a: any) => a.init.name)).toEqual(names);
    expect(riders.map((a: any) => a.init.name)).toEqual(names);
    expect(new Set(summons.map((a: any) => a.id)).size).toBe(types.length * 2);
    for (const summon of summons) {
      expect(summon.id).toHaveLength(16);
      expect(summon.overrides?.data).toMatchObject({
        bonuses: { hp: "2 * @details.level" },
        creatureTypes: ["celestial", "fey", "fiend"],
        summon: { mode: "cr", prompt: true },
      });
    }
    // usable summons spend Familiar Friend's free cast and a level-scaling slot, the player
    // unticking whichever was not used; rider copies leave payment to the enchanted spell
    for (const summon of usable) {
      expect(summon.overrides).toMatchObject({
        itemConsumeTargetName: "feat:familiar-friend",
        addSpellSlotConsume: true,
        addSpellSlotScalingMode: "level",
        addConsumptionScalingMax: "9",
      });
    }
    for (const summon of riders) {
      expect(summon.overrides).toMatchObject({ noConsumeTargets: true, addItemConsume: false, addSpellSlotConsume: false });
    }

    const resistances = enricher.effects.filter((e: any) => e.name.endsWith("Resistance"));
    expect(resistances.map((e: any) => [e.activityMatch, e.changes[0].value])).toEqual(
      types.map((t, i) => [names[i], t]),
    );

    const enchant = activities.find((a: any) => a.init.type === "enchant");
    expect(enchant?.init?.name).toBe(enchantName);
    expect(enchant?.overrides?.data).toMatchObject({ restrictions: { type: "spell" } });
    const profile = enricher.effects.find((e: any) => e.type === "enchant");
    expect(profile).toMatchObject({ name: enchantName, activityMatch: enchantName });
    expect(profile?.data?.flags?.ddbimporter?.activityRiders).toEqual(riders.map((a: any) => a.id));

    expect(enricher.override.descriptionSuffix).toContain("Implementation Details");
  });

  it("Elemental Familiar scopes Prone to Energy Pulse and notes the size limit", () => {
    const enricher = makeEnricherData(FeatEnrichers.ElementalFamiliar, { name: "Elemental Familiar (Charisma)" });
    expect(enricher.clearAutoEffects).toBe(true);
    expect(enricher.effects[0]).toMatchObject({
      activityMatch: "Energy Pulse",
      statuses: ["prone"],
      options: { description: expect.stringContaining("Medium or smaller") },
    });
  });

  it("Warlike Familiar's Intercept Attack rolls the proficiency bonus AC boost", () => {
    const activity = makeEnricherData(FeatEnrichers.WarlikeFamiliar, { name: "Warlike Familiar (Charisma)" }).activity;
    expect(activity).toMatchObject({ activationType: "reaction", data: { roll: { name: "Armor Class Bonus", formula: "@prof" } } });
    const override = makeEnricherData(FeatEnrichers.WarlikeFamiliar, { name: "Warlike Familiar (Charisma)" }).override;
    expect(override.descriptionSuffix).toContain("Proficiency Bonus");
  });
});

describe("Arcana Unleashed origin feat check bonuses follow the skill's ability", () => {
  it("Arcane Eloquence needs a Charisma check with the skill", () => {
    const change = makeEnricherData(FeatEnrichers.ArcaneEloquence).effects[0].changes![0];
    expect(JSON.parse(String(change.conditions))).toEqual([
      { k: "roll.skill", o: "in", v: ["dec", "itm", "per"] },
      { k: "roll.ability", o: "exact", v: "cha" },
    ]);
  });

  it("Arcane Undertaker pairs History with Intelligence and Medicine with Wisdom", () => {
    const change = makeEnricherData(FeatEnrichers.ArcaneUndertaker).effects[0].changes![0];
    const conditions = JSON.parse(String(change.conditions));
    expect(conditions.o).toBe("OR");
    expect(conditions.v).toHaveLength(2);
  });
});

describe("feat NakudamasElectricBloodline", () => {
  const name = "Nakudama’s Electric Bloodline";
  const attack = (activityName: string) => ({
    type: "attack",
    name: activityName,
    damage: { includeBase: true, parts: [{ number: 1, denomination: 12, bonus: "@mod", types: ["lightning"] }] },
  });

  it("rolls the feat's tongue dice scale on both tongue attacks and leaves the grapple save alone", async () => {
    const data = {
      system: {
        activities: {
          str: attack("Electric Tongue (Str.)"),
          dex: attack("Electric Tongue (Dex.)"),
          save: { type: "save", name: "Electric Body", damage: { parts: [{ number: 1, denomination: 10, types: ["lightning"] }] } },
        },
      },
    };
    const e: any = makeEnricherData(FeatEnrichers.NakudamasElectricBloodline, { name, data });
    // the feat itself, not one of its actions, so the scale identifier comes from its own name
    e.ddbEnricher.findActionParent = () => null;
    expect(e.tongueFormula).toBe("@scale.nakudamas-electric-bloodline.tongue + @mod");
    await e.override.func({ enricher: { data } });
    for (const key of ["str", "dex"]) {
      const parts = (data.system.activities as any)[key].damage.parts;
      expect(parts).toHaveLength(1);
      expect(parts[0].custom).toEqual({ enabled: true, formula: "@scale.nakudamas-electric-bloodline.tongue + @mod" });
      expect(parts[0].types).toEqual(["lightning"]);
    }
    expect((data.system.activities as any).save.damage.parts[0].denomination).toBe(10);
  });

  it("adds the lightning resistance DDB sends no modifier for", () => {
    const [effect] = makeEnricherData(FeatEnrichers.NakudamasElectricBloodline, { name }).effects;
    expect(effect.options?.transfer).toBe(true);
    expect(effect.changes?.map((change: any) => change.key)).toEqual(["system.traits.dr.value"]);
  });
});

describe("Greater Mark feats", () => {
  it("keep their DDB actions as activities beside the intuition die upgrade", () => {
    const enricher = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Mark of Warding" });
    // the Generic action build is what carries Improved Warding, Subdue Animal and Mark of Inspiration
    expect(enricher.useDefaultAdditionalActivities).toBe(true);
    expect(enricher.override).toBeNull();
    expect(enricher.effects).toEqual([expect.objectContaining({
      options: { transfer: true, durationSeconds: null, expiry: null },
      changes: [{ key: "system.scale.mark-warding.die.faces", type: "upgrade", value: "6", priority: 20 }],
    })]);
    expect(enricher.effects).toHaveLength(1);
  });

  it("Greater Mark of Handling's text-built Frightened belongs to Subdue Animal alone", () => {
    const enricher = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Mark of Handling" });
    expect(enricher.effects).toHaveLength(2);
    // noCreate merges into the parser's "Status: Frightened" rather than adding a second effect
    expect(enricher.effects[1]).toEqual({
      name: "Subdue Animal: Frightened",
      noCreate: true,
      activityMatch: "Subdue Animal",
    });
    expect(enricher.effects[0].changes?.[0].key).toBe("system.scale.mark-handling.die.faces");
  });
});

/**
 * Feats that raise "X or Y" key an activity off the raised ability. A recorded pick gives one
 * activity; the muncher, or a character with no pick, gets one per ability (the official shape).
 */
describe("feat activities keyed off the raised ability", () => {
  const FEAT_ID = 4242;
  const pickedBy = (kind: "choice" | "modifier" | "none", ability: string) => ({
    ddbParser: { isMuncher: false, ddbDefinition: { id: FEAT_ID } },
    character: {
      choices: {
        feat: kind === "choice" ? [{ componentId: FEAT_ID, componentTypeId: 7, type: 2, optionValue: 11 }] : [],
        choiceDefinitions: [{ id: "7-2", options: [{ id: 11, label: `${ability} Score` }] }],
      },
      modifiers: {
        feat: kind === "modifier"
          ? [{ componentId: FEAT_ID, type: "bonus", subType: `${ability.toLowerCase()}-score` }]
          : [{ componentId: FEAT_ID, type: "bonus", subType: "choose-strength-or-dexterity" }],
        class: [], race: [], background: [], item: [], condition: [],
      },
    },
  });

  it.each(["choice", "modifier"] as const)("builds one Fairy Trickster save from a pick recorded as a %s", (kind) => {
    const e: any = makeEnricherData(FeatEnrichers.FairyTrickster, pickedBy(kind, "Charisma"));
    expect(e.activity.name).toBe("Flustering Strike");
    expect(e.activity.data.save.dc.calculation).toBe("cha");
    expect(e.additionalActivities).toEqual([]);
  });

  it.each([
    ["muncher", { ddbParser: { isMuncher: true, ddbDefinition: { id: FEAT_ID } } }],
    ["no pick", pickedBy("none", "Charisma")],
  ])("builds a Fairy Trickster save per ability for the %s", (_label, options) => {
    const e: any = makeEnricherData(FeatEnrichers.FairyTrickster, options);
    expect(e.activity.name).toBe("Flustering Strike (Dexterity)");
    expect(e.activity.data.save.dc.calculation).toBe("dex");
    expect(e.additionalActivities).toEqual([
      expect.objectContaining({
        duplicate: true,
        overrides: expect.objectContaining({ name: "Flustering Strike (Charisma)" }),
      }),
    ]);
    // one Flustered effect for every save
    expect(e.effects[0].activityTypesMatch).toEqual(["save"]);
  });

  it("splits Purple Dragon Commandant's Encourage Ally per ability without a pick", () => {
    const unpicked: any = makeEnricherData(FeatEnrichers.PurpleDragonCommandant, pickedBy("none", "Dexterity"));
    expect(unpicked.activity.name).toBe("Encourage Ally (Strength)");
    expect(unpicked.activity.data.healing.bonus).toBe("@abilities.str.mod");
    expect(unpicked.additionalActivities[0].overrides.name).toBe("Encourage Ally (Dexterity)");
    expect(unpicked.additionalActivities[0].overrides.data.healing.bonus).toBe("@abilities.dex.mod");

    const picked: any = makeEnricherData(FeatEnrichers.PurpleDragonCommandant, pickedBy("modifier", "Dexterity"));
    expect(picked.activity.name).toBe("Encourage Ally");
    expect(picked.activity.data.healing.bonus).toBe("@abilities.dex.mod");
    expect(picked.additionalActivities).toEqual([]);
  });
});

describe("feat uses DDB sends with the Other reset", () => {
  const action = (name: string, numberUsed = 0) => ({ name, limitedUse: { maxUses: 1, numberUsed, resetType: 4 } });

  it.each([
    [FeatEnrichers.ColdCaster, "Frostbite", "turn"],
    [FeatEnrichers.BoonOfPoisonMastery, "Perfect Poisoner", "turn"],
    [FeatEnrichers.BoonOfFortunesFavor, "Saving Throw Reroll", "turnStart"],
    [FeatEnrichers.ActionHero, "Heroic Moment", "day"],
  ])("%o takes the period its text gives and keeps the DDB action activities", (Enricher, actionName, period) => {
    const e: any = makeEnricherData(Enricher as any, { actions: { feat: [action(actionName as string, 1)] } });
    expect(e.useDefaultAdditionalActivities).toBe(true);
    expect(e.override.uses).toEqual({ spent: 1, max: "1", recovery: [{ period, type: "recoverAll", formula: undefined }] });
  });

  it("gives Charm Twister no uses and frees its Twisted Hex", () => {
    const e: any = makeEnricherData(FeatEnrichers.CharmTwister, { actions: { feat: [action("Twisted Hex: Wisdom"), action("Unrelated")] } });
    expect(e.override).toEqual({ uses: { spent: 0, max: "", recovery: [] }, noConsumeTargetActivities: ["Twisted Hex: Wisdom"] });
  });
});

describe("PHB 2014 feat pass", () => {
  it.each([true, false])("Heavy Armor Master reduction is suppressed out of heavy armor on 6.1 (is2014 %s)", (is2014) => {
    withSystemVersion("6.1.0", () => {
      const [effect]: any[] = makeEnricherData(FeatEnrichers.HeavyArmorMaster, { is2014 }).effects;
      expect(JSON.parse(effect.data.system.conditions))
        .toEqual({ k: "attributes.ac.equippedArmor.system.type.value", o: "exact", v: "heavy" });
    });
  });

  // 6.0.x finds the equipped armor only after effects apply, so the condition would never match
  it("Heavy Armor Master stays ungated before dnd5e 6.1", () => {
    withSystemVersion("6.0.6", () => {
      const [effect]: any[] = makeEnricherData(FeatEnrichers.HeavyArmorMaster, { is2014: false }).effects;
      expect(effect.data.system).toBeUndefined();
    });
  });

  it("Charger: 2014 claims a flat +5 with no AC5e effect, 2024 claims 1d8 with one", () => {
    const legacy: any = makeEnricherData(FeatEnrichers.Charger, { is2014: true });
    expect(legacy.activity.data.damage.parts[0].bonus).toBe("5");
    expect(legacy.effects).toEqual([]);
    const modern: any = makeEnricherData(FeatEnrichers.Charger, { is2014: false });
    expect(modern.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8 });
    expect(modern.effects).toHaveLength(1);
  });

  it("Mage Slayer: 2014 is the reaction attack with no uses, 2024 Guarded Mind recovers on a Short Rest", () => {
    const legacy = makeEnricherData(FeatEnrichers.MageSlayer, { is2014: true });
    expect(legacy.activity).toMatchObject({ name: "Mage Slayer Attack", activationType: "reaction" });
    expect(legacy.override.uses).toBeUndefined();
    const modern: any = makeEnricherData(FeatEnrichers.MageSlayer, { is2014: false });
    expect(modern.activity).toMatchObject({ name: "Guarded Mind", activationType: "special" });
    expect(modern.override.uses.recovery).toEqual([{ period: "sr", type: "recoverAll", formula: "" }]);
  });

  it("Ritual Caster 2024: Quick Ritual recovers on a Long Rest", () => {
    const enricher = makeEnricherData(FeatEnrichers.RitualCaster, { is2014: false });
    expect(enricher.override?.uses?.recovery).toEqual([{ period: "lr", type: "recoverAll", formula: "" }]);
  });
});

describe("Adept of the White Robes Protective Ward", () => {
  const name = "Adept of the White Robes: Protective Ward";
  const ward = (character: Record<string, any> = {}) => makeEnricherData(FeatEnrichers.AdeptOfTheWhiteRobes, {
    name,
    isAction: true,
    character,
    ddbParser: { ddbDefinition: { componentId: 1158424 } },
  }) as any;
  const grant = { spells: { feat: [{ componentId: 1158424, spellCastingAbilityId: 4, definition: { name: "Test Spell" } }] } };

  it("adds the ability DDB stamps on the feat's granted spell", () => {
    expect(ward(grant).activity.data.roll.formula).toBe("(@scaling)d6 + @abilities.int.mod");
  });

  it("falls back to the spellcasting ability without a granted spell", () => {
    expect(ward().activity.data.roll.formula).toBe("(@scaling)d6 + @attributes.spell.mod");
    expect(ward().additionalActivities).toEqual([]);
  });

  it("adds a Pact Magic ward spending a pact slot", () => {
    const warlock = {
      ...grant,
      classes: [{
        level: 5,
        definition: { name: "Warlock" },
        subclassDefinition: null,
        classFeatures: [{ definition: { name: "Pact Magic", requiredLevel: 1 } }],
      }],
    };
    const enricher = ward(warlock);
    expect(enricher.addToDefaultAdditionalActivities).toBe(true);
    const [pact] = enricher.additionalActivities;
    expect(pact.init.name).toBe("Protective Ward (Pact Magic)");
    expect(pact.build.rollOverride.formula).toBe("(@spells.pact.level)d6 + @abilities.int.mod");
    expect(pact.build.consumptionOverride.targets).toEqual([
      expect.objectContaining({ type: "attribute", target: "spells.pact.value", value: "1" }),
    ]);
  });
});

describe("Knight of the Sword Demoralizing Strike", () => {
  it("puts the successful save's effect on its own free activity, built on DDB's action", () => {
    const action: any = makeEnricherData(FeatEnrichers.KnightOfTheSword, { name: "Knight of the Sword: Demoralizing Strike", isAction: true });
    expect(action.addToDefaultAdditionalActivities).toBe(true);
    expect(action.additionalActivities.map((a: any) => a.init.name)).toEqual(["Demoralizing Strike: Saved"]);
    expect(action.additionalActivities[0].overrides.noConsumeTargets).toBe(true);
    // the parsed Frightened would link to both activities, so it is rebuilt on the save alone
    expect(action.clearAutoEffects).toBe(true);
    expect(action.effects).toEqual([
      expect.objectContaining({ name: "Status: Frightened", activityMatch: "Knight of the Sword: Demoralizing Strike", statuses: ["Frightened"] }),
      expect.objectContaining({ name: "Demoralized", activityMatch: "Demoralizing Strike: Saved" }),
    ]);

    const feat: any = makeEnricherData(FeatEnrichers.KnightOfTheSword, { name: "Knight of the Sword" });
    expect(feat.additionalActivities).toEqual([]);
    expect(feat.effects).toEqual([]);
  });
});

describe("PHB 2024 feat pass", () => {
  it("returns Boon of Fate's use on a Short Rest and on rolling Initiative", () => {
    const enricher = makeEnricherData(FeatEnrichers.BoonOfFate, { name: "Boon of Fate" });
    expect(enricher.override.uses?.recovery?.map((r: any) => r.period)).toEqual(["sr", "initiative"]);
  });

  it("links Protected to the Protect reaction, imposing Disadvantage through midi-qol and AC5e", () => {
    const enricher = makeEnricherData(FeatEnrichers.Protection, { name: "Protection" });
    expect(enricher.activity).toMatchObject({ id: "utilityProtefNe0", name: "Protect", activationType: "reaction", targetType: "creature" });
    expect(enricher.effects).toEqual([expect.objectContaining({
      name: "Protected",
      activityMatch: "Protect",
      options: expect.objectContaining({ expiry: "sourceStart" }),
      midiChanges: [expect.objectContaining({ key: "flags.midi-qol.grants.disadvantage.attack.all", value: "1" })],
      ac5eChanges: [expect.objectContaining({ key: "flags.automated-conditions-5e.grants.attack.disadvantage", value: "checkDistance(opponentId, effectOriginTokenId) <= 5" })],
    })]);
  });
});

describe("EFotA feat pass", () => {
  const greaterAberrant = { feats: [{ definition: { name: "Greater Aberrant Mark" } }] };

  it("raises Aberrant Dragonmark's die scale from Greater Aberrant Mark", () => {
    const enricher = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Aberrant Mark" });
    expect(enricher.effects[0].changes?.[0].key).toBe("system.scale.aberrant-dragonmark.die.faces");
  });

  it("rolls Aberrant Fortitude from the die scale, whatever Greater feats the character has", () => {
    const plain = makeEnricherData(FeatEnrichers.AbberantDragonmark, { name: "Aberrant Dragonmark" });
    expect((plain.activity?.data as any)?.roll?.formula).toBe("@scale.aberrant-dragonmark.die");
    expect(plain.additionalAdvancements).toEqual([expect.objectContaining({ type: "ScaleValue" })]);
    expect(plain.override?.uses?.recovery?.[0]?.period).toBe("lr");
    const greater = makeEnricherData(FeatEnrichers.AbberantDragonmark, { name: "Aberrant Dragonmark", character: greaterAberrant });
    expect(greater.override?.uses?.recovery?.[0]?.period).toBe("lr");
    expect(makeEnricherData(FeatEnrichers.AbberantDragonmark, { name: "Aberrant Dragonmark", is2014: true }).additionalAdvancements).toEqual([]);
  });

  it("carries Improved Fortitude's Short Rest recovery as an enchantment on Aberrant Dragonmark", () => {
    const greater = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Aberrant Mark" });
    // DDB's own Improved Fortitude action must not pick up the enchantment
    const enchant = greater.additionalActivities.find((a: any) => a.init.name === "Apply Improved Fortitude");
    expect(enchant).toMatchObject({
      id: "ddbGrAbMarkEnc01",
      init: { type: "enchant" },
      overrides: { data: { restrictions: { type: "feat" }, duration: { units: "perm" } } },
    });
    const [profile, copy] = greater.effects.filter((e: any) => e.type === "enchant");
    expect(profile).toMatchObject({
      name: "Improved Fortitude",
      activityMatch: "Apply Improved Fortitude",
      changes: [{ key: "system.uses.recovery", type: "override", value: [{ period: "sr", type: "recoverAll" }] }],
      data: { _id: "ddbGrAbMarkEff01", system: { magical: false } },
    });
    expect(copy.activityMatch).toBeUndefined();
    expect(copy.data).toMatchObject({ _id: "ddbGrAbMarkAeff1", flags: { ddbimporter: { noeffect: true } } });
    expect(greater.additionalAdvancements).toEqual([expect.objectContaining({
      type: "ModifyItem",
      level: 0,
      configuration: { changes: [expect.objectContaining({ _id: "ddbGrAbMarkAeff1", identifiers: ["feat:aberrant-dragonmark"] })] },
    })]);
    expect(greater.override?.data?.flags?.ddbimporter?.transferEnchantment).toEqual({
      targetItemName: "Aberrant Dragonmark", effectId: "ddbGrAbMarkEff01", activityId: "ddbGrAbMarkEnc01",
    });
    // a compendium copy relies on the advancement: no character item to transfer to
    const munched = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Aberrant Mark", ddbParser: { isMuncher: true } });
    expect(munched.override).toBeNull();
    expect(munched.additionalAdvancements).toHaveLength(1);
  });

  it("builds Mark of Inspiration as Force damage from one or two spent Hit Dice", () => {
    const enricher = makeEnricherData(FeatEnrichers.MarkOfInspiration, { name: "Mark of Inspiration", isAction: true });
    expect((enricher.activity?.data as any)?.damage?.parts?.[0]).toMatchObject({ types: ["force"], custom: { enabled: true, formula: "@consumed.hd" } });
    expect(enricher.activity?.data?.consumption).toMatchObject({
      scaling: { allowed: true, max: "2" },
      targets: [expect.objectContaining({ type: "itemUses" }), expect.objectContaining({ type: "hitDice", target: "largest" })],
    });
    expect(enricher.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "Mark of Inspiration (Smallest Hit Die)",
      "Mark of Inspiration: Temporary Hit Points",
    ]);
  });

  it("rides Improved Storm's free cast onto Mark of Storm's Gust of Wind, spending the mark's use", () => {
    const greater = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Mark of Storm" });
    expect(greater.additionalActivities.map((a: any) => a.init.name)).toEqual(["Apply Improved Storm", "Cast (Improved Storm)"]);
    const [enchant, cast] = greater.additionalActivities;
    expect(enchant).toMatchObject({ id: "ddbGrStormEnch01", overrides: { data: { restrictions: { type: "spell", allowMagical: true } } } });
    expect(cast).toMatchObject({
      id: "ddbGrStormCast01",
      init: { type: "save" },
      build: { saveOverride: { ability: ["str"], dc: { calculation: "spellcasting" } } },
      overrides: {
        removeSpellSlotConsume: true,
        addItemConsume: true,
        itemConsumeTargetName: "feat:mark-storm",
        data: {
          duration: { value: "1", units: "minute", concentration: true },
          target: { template: { type: "line", size: "60", width: "10" } },
          // the spell's own Ongoing Save, a sibling once the cast rides on Gust of Wind
          behaviors: [expect.objectContaining({ type: "ddbMacro", config: expect.objectContaining({ activity: "ddbGustWiZoneSa1" }) })],
        },
      },
    });
    const enchantEffects = greater.effects.filter((e: any) => e.type === "enchant");
    expect(enchantEffects[0]).toMatchObject({
      activityMatch: "Apply Improved Storm",
      changes: [],
      data: { _id: "ddbGrStormEff001", flags: { ddbimporter: { activityRiders: ["ddbGrStormCast01"] } } },
    });
    // the advancement's copy has no activity profile to read its riders from
    expect(enchantEffects[1].data).toMatchObject({ _id: "ddbGrStormAeff01", system: { rider: { activities: ["ddbGrStormCast01"] } } });
    expect(greater.effects.find((e: any) => e.name === "Improved Storm: Fly Speed")).toMatchObject({
      activityMatch: "Cast (Improved Storm)",
      options: { transfer: false },
      changes: [expect.objectContaining({ key: "system.attributes.movement.speeds.fly", type: "upgrade", value: "60" })],
    });
    expect(greater.override?.data?.flags?.ddbimporter?.transferEnchantment).toEqual({
      // Mark of Storm also grants Thunderclap, which must not get the cast
      targetItemMatches: [
        { field: "flags.ddbimporter.dndbeyond.lookupName", value: "Mark of Storm" },
        { field: "system.identifier", value: "gust-of-wind" },
      ],
      effectId: "ddbGrStormEff001",
      activityId: "ddbGrStormEnch01",
    });
    expect(greater.additionalAdvancements).toEqual([expect.objectContaining({
      type: "ModifyItem",
      configuration: { changes: [expect.objectContaining({ _id: "ddbGrStormAeff01", identifiers: ["spell:gust-of-wind"] })] },
    })]);
    const granted = (identifier: string) => ({
      type: "spell",
      system: { identifier },
      flags: { ddbimporter: { dndbeyond: { lookupName: "Mark of Storm" } } },
    }) as unknown as TAll5eDocuments;
    const matches = greater.override?.data?.flags?.ddbimporter?.transferEnchantment?.targetItemMatches ?? [];
    expect(matchFields(granted("gust-of-wind"), matches)).toBe(true);
    expect(matchFields(granted("thunderclap"), matches)).toBe(false);
    // the lesser items stay as they are with the Greater feat on the character
    const greaterStorm = { feats: [{ definition: { name: "Greater Mark of Storm" } }] };
    const mark = makeEnricherData(FeatEnrichers.MarkOfStorm, { name: "Mark of Storm", character: greaterStorm });
    expect(mark.additionalActivities.map((a: any) => a.init.name)).toEqual(["Gust of Wind"]);
    expect(mark.override?.uses).toMatchObject({ max: "1" });
    const gust = makeEnricherData(SpellEnrichers.GustOfWind, { name: "Gust of Wind", character: greaterStorm, ddbParser: { lookupName: "Mark of Storm" } });
    expect(gust.effects).toEqual([]);
    expect(gust.additionalActivities.map((a: any) => a.overrides?.name)).toEqual(["Ongoing Save"]);
  });

  it("adds Improved Hospitality per ability and Improved Healing's min3", () => {
    const hospitality = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Mark of Hospitality" });
    expect(hospitality.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "Improved Hospitality (Intelligence)", "Improved Hospitality (Wisdom)", "Improved Hospitality (Charisma)",
    ]);
    expect(hospitality.override?.uses).toMatchObject({ max: "1" });
    const healing = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Mark of Healing" });
    expect(healing.effects[1].ac5eChanges?.[0]).toMatchObject({
      key: "flags.automated-conditions-5e.damage.modifier",
      value: "modifier=min3; isHeal && item.identifier === 'cure-wounds'",
    });
  });

  it("carries Improved Healing as enchantments: min3 on every Cure Wounds, Proficiency Bonus free casts", () => {
    const healing = makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Mark of Healing" });
    expect(healing.additionalActivities.find((a: any) => a.init.name === "Apply Improved Healing")).toMatchObject({
      id: "ddbGrHealEnch001",
      // the free casts are on the Mark of Healing feat, the healing dice on the spells
      overrides: { data: { restrictions: { type: "", allowMagical: true } } },
    });
    const enchants = healing.effects.filter((e: any) => e.type === "enchant");
    expect(enchants.map((e: any) => [e.name, e.data._id, e.activityMatch ?? null])).toEqual([
      ["Improved Healing: Healing Dice", "ddbGrHealDiceE01", "Apply Improved Healing"],
      ["Improved Healing: Healing Dice", "ddbGrHealDiceA01", null],
      ["Improved Healing: Free Casts", "ddbGrHealCastE01", "Apply Improved Healing"],
      ["Improved Healing: Free Casts (Spell)", "ddbGrHealUsesE01", "Apply Improved Healing"],
    ]);
    expect(enchants[0].changes).toEqual([expect.objectContaining({ key: "activities[heal].healing.modifiers", type: "add", value: "min3" })]);
    // the id the spell grant parser gives Mark of Healing's Cure Wounds cast (seen on a live import)
    expect(enchants[2].changes).toEqual([expect.objectContaining({ key: "system.activities.grCureWoundIMaOH.uses.max", type: "override", value: "@prof" })]);
    expect(enchants[3].changes).toEqual([expect.objectContaining({ key: "system.uses.max", type: "override", value: "@prof" })]);
    // the AC5e effect stays alongside
    expect(healing.effects.some((e: any) => e.name === "Improved Healing" && e.ac5eOnly)).toBe(true);
    // the free casts cannot be told apart by identifier, so only the dice reach the advancement
    expect(healing.additionalAdvancements).toEqual([expect.objectContaining({
      type: "ModifyItem",
      configuration: { changes: [expect.objectContaining({ _id: "ddbGrHealDiceA01", identifiers: ["spell:cure-wounds"] })] },
    })]);
    const transfers = healing.override?.data?.flags?.ddbimporter?.transferEnchantment;
    expect(Array.isArray(transfers)).toBe(true);
    const [dice, cast, uses] = transfers as IDDBImporterTransferEnchantmentFlags[];
    expect(dice).toMatchObject({ effectId: "ddbGrHealDiceE01", activityId: "ddbGrHealEnch001" });
    expect(cast).toMatchObject({ effectId: "ddbGrHealCastE01", activityId: "ddbGrHealEnch001" });
    expect(uses).toMatchObject({ effectId: "ddbGrHealUsesE01", activityId: "ddbGrHealEnch001" });
    const mark = (activities: Record<string, unknown>) => ({
      type: "feat",
      _source: { system: { activities } },
      flags: { ddbimporter: { originalName: "Mark of Healing" } },
    }) as unknown as TAll5eDocuments;
    expect(matchFields(mark({ grCureWoundIMaOH: { type: "cast" } }), cast.targetItemMatches!)).toBe(true);
    // no cast to change (the spell-copy fallback): nothing is written onto the feat
    expect(matchFields(mark({}), cast.targetItemMatches!)).toBe(false);
    const cure = (lookupName: string, usesSpellSlot: boolean) => ({
      type: "spell",
      system: { identifier: "cure-wounds" },
      flags: { ddbimporter: { dndbeyond: { lookupName, usesSpellSlot } } },
    }) as unknown as TAll5eDocuments;
    expect(matchFields(cure("Mark of Healing", false), dice.targetItemMatches!)).toBe(true);
    expect(matchFields(cure("Bard", true), dice.targetItemMatches!)).toBe(true);
    expect(matchFields(cure("Mark of Healing", false), uses.targetItemMatches!)).toBe(true);
    expect(matchFields(cure("Mark of Healing", true), uses.targetItemMatches!)).toBe(false);
    expect(matchFields(cure("Bard", false), uses.targetItemMatches!)).toBe(false);
    expect(makeEnricherData(FeatEnrichers._GreaterMarkOf, { name: "Greater Mark of Healing", ddbParser: { isMuncher: true } }).override).toBeNull();
  });
});

describe("Heroes of Faerûn feat pass", () => {
  it("builds Boon of Bountiful Health's Augmented Health bonus and a Superior Recuperation per Hit Die size", () => {
    const munched = makeEnricherData(FeatEnrichers.BoonOfBountifulHealth, { name: "Boon of Bountiful Health", ddbParser: { isMuncher: true } });
    // a separate Temporary Hit Points heal would not stack, so the +5 rides on every grant
    expect(munched.effects).toEqual([expect.objectContaining({
      name: "Augmented Health",
      changes: [expect.objectContaining({ key: "system.traits.dm.amount.temphp", type: "add", value: "5" })],
    })]);
    expect(munched.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "Superior Recuperation (d12)", "Superior Recuperation (d10)", "Superior Recuperation (d8)", "Superior Recuperation (d6)",
    ]);
    expect(munched.additionalActivities[0].build).toMatchObject({
      healingPart: expect.objectContaining({ custom: { enabled: true, formula: "@scaling * (12 + @abilities.con.mod)" } }),
      consumptionOverride: { scaling: { allowed: true }, targets: [expect.objectContaining({ type: "hitDice", target: "d12" })] },
    });
    const character = makeEnricherData(FeatEnrichers.BoonOfBountifulHealth, {
      name: "Boon of Bountiful Health",
      ddbParser: { ddbCharacter: { source: { ddb: { character: { classes: [{ definition: { hitDice: 8 } }, { definition: { hitDice: 10 } }, { definition: { hitDice: 8 } }] } } } } },
    });
    expect(character.additionalActivities.map((a: any) => a.init.name)).toEqual(["Superior Recuperation (d10)", "Superior Recuperation (d8)"]);
  });

  it("gives Flee, Fools! the Charisma DC and leaves the Boon of Terror feat alone", () => {
    const action = makeEnricherData(FeatEnrichers.BoonOfTerror, { name: "Flee, Fools!", isAction: true });
    expect((action.activity?.data as any)?.save).toEqual({ ability: ["wis"], dc: { calculation: "cha", formula: "" } });
    expect(makeEnricherData(FeatEnrichers.BoonOfTerror, { name: "Boon of Terror" }).activity).toBeNull();
  });

  it("makes Retaliate a Reaction and Versatile Merc a free Long Rest activation", () => {
    const retaliate = makeEnricherData(FeatEnrichers.ZhentarimTactics, { name: "Retaliate", isAction: true });
    expect(retaliate.activity).toMatchObject({ activationType: "reaction" });
    const merc = makeEnricherData(FeatEnrichers.ZhentarimTactics, { name: "Versatile Merc: Assign Expertise", isAction: true });
    expect(merc.activity).toMatchObject({ activationType: "longRest", noConsumeTargets: true });
    expect(merc.override).toBeNull();
    expect(makeEnricherData(FeatEnrichers.ZhentarimTactics, { name: "Zhentarim Tactics" }).override?.uses).toEqual({ spent: 0, max: "", recovery: [] });
  });

  it("uses Dragon's Terror as a Bonus Action and gates Stronger Together on a nearby ally with AC5e", () => {
    const scarred = makeEnricherData(FeatEnrichers.Dragonscarred, { name: "Dragonscarred" });
    expect(scarred.additionalActivities[0].overrides).toMatchObject({ activationType: "bonus" });
    const order = makeEnricherData(FeatEnrichers.OrdersResilience, { name: "Order's Resilience" });
    expect(order.effects[1].ac5eChanges?.[0]).toMatchObject({
      key: "flags.automated-conditions-5e.save.advantage",
      value: "ability.str && !rollingActor.statuses.incapacitated && checkNearby(tokenId, 'ally', 5, {count: 1})",
    });
  });
});

describe("Astarion's Book of Hungers feat pass", () => {
  it("makes Sanguine Feast a heal per Hit Die size spending a use and the die", () => {
    const feast = makeEnricherData(FeatEnrichers.Bloodlust, { name: "Sanguine Feast", isAction: true });
    expect((feast.activity?.data as any)?.healing).toMatchObject({ custom: { enabled: true, formula: "@consumed.hd + @abilities.con.mod" } });
    expect((feast.activity?.data as any)?.consumption.targets).toEqual([
      expect.objectContaining({ type: "itemUses" }), expect.objectContaining({ type: "hitDice", target: "largest" }),
    ]);
    expect(feast.additionalActivities.map((a: any) => a.init.name)).toEqual(["Sanguine Feast (Smallest Hit Die)"]);
    expect(makeEnricherData(FeatEnrichers.Bloodlust, { name: "Bloodlust" }).activity).toBeNull();
  });

  it("gives Sun's Healing its own Short Rest use and a Hit Die heal", () => {
    const sun = makeEnricherData(FeatEnrichers.LightBringer, { name: "Sun's Healing", isAction: true });
    expect(sun.activity).toMatchObject({ activationType: "bonus" });
    expect((sun.activity?.data as any)?.uses).toMatchObject({ max: "1", recovery: [{ period: "sr" }] });
    expect((sun.activity?.data as any)?.consumption.targets.map((t: any) => t.type)).toEqual(["activityUses", "hitDice"]);
  });

  it.each([
    [FeatEnrichers.LoveBites, "Love Bites", "Endearing Pain", "Charmed", "sourceStart"],
    [FeatEnrichers.Putrefy, "Putrefy", "Necrosis", "Poisoned", "sourceStart"],
    [FeatEnrichers.Rebuke, "Rebuke", "Radiant Strike", "Prone", undefined],
  ])("links %s's condition to its DDB action", (Enricher: any, name: string, activity: string, status: string, expiry?: string) => {
    const [effect] = (makeEnricherData(Enricher, { name }) as any).effects as IDDBEffectHint[];
    expect(effect).toMatchObject({ name: `${activity}: ${status}`, activityMatch: activity, statuses: [status] });
    expect(effect.options?.expiry).toBe(expiry);
    expect((makeEnricherData(Enricher, { name: activity, isAction: true }) as any).effects).toEqual([]);
  });

  it("adds Toughened Flesh's resistances, Dodging, Burst of Sunlight's light and Inevitable Betrayal", () => {
    expect(makeEnricherData(FeatEnrichers.DeliciousPain, { name: "Delicious Pain" }).effects[0].changes).toHaveLength(3);
    expect(makeEnricherData(FeatEnrichers.BoonOfLoomingShadows, { name: "Boon of Looming Shadows" }).effects[0]).toMatchObject({ statuses: ["dodging"], activityMatch: "Dancing Silhouette: Dodge" });
    expect(makeEnricherData(FeatEnrichers.BoonOfBlazingDawn, { name: "Boon of Blazing Dawn" }).effects[0].changes?.map((c: any) => c.key)).toEqual([
      "token.light.bright", "token.light.dim", "token.light.color", "token.light.alpha",
    ]);
    expect(makeEnricherData(FeatEnrichers.TreacherousAllure, { name: "Treacherous Allure" }).effects[0].ac5eChanges?.[0]).toMatchObject({
      key: "flags.automated-conditions-5e.attack.advantage", value: "opponentActor.statuses.charmed",
    });
  });
});

describe("Exploring Eberron feat pass", () => {
  it("carries Superior Shifting as an enchantment on Shifting, applied on import or by its advancement", () => {
    const enricher = makeEnricherData(FeatEnrichers.SuperiorShifting, { name: "Superior Shifting" });
    expect(enricher.type).toBe("enchant");
    expect(enricher.activity).toMatchObject({
      id: "ddbSupShiftEnc01",
      data: { duration: { units: "perm" }, restrictions: { type: "feat", categories: ["race"] } },
    });
    const [profile, copy] = enricher.effects;
    expect(profile).toMatchObject({
      type: "enchant",
      activityMatch: "Apply Superior Shifting",
      options: { durationSeconds: null, expiry: null },
      data: { _id: "ddbSupShiftEff01", system: { magical: false } },
    });
    expect(profile.changes).toEqual([
      expect.objectContaining({ key: "system.uses.max", type: "add", value: "+ 1" }),
      expect.objectContaining({
        key: "system.uses.recovery",
        type: "override",
        value: [{ period: "sr", type: "formula", formula: "1" }, { period: "lr", type: "recoverAll" }],
      }),
      expect.objectContaining({ key: "activities[enchant].duration.value", type: "override", value: "10" }),
      expect.objectContaining({ key: "activities[enchant].activation.condition", type: "override" }),
    ]);
    expect(copy.activityMatch).toBeUndefined();
    expect(copy.data).toMatchObject({ _id: "ddbSupShiftAeff1", flags: { ddbimporter: { noeffect: true } } });
    expect(enricher.additionalAdvancements).toEqual([expect.objectContaining({
      type: "ModifyItem",
      level: 0,
      configuration: { changes: [expect.objectContaining({ _id: "ddbSupShiftAeff1", identifiers: ["feat:shifting"] })] },
    })]);
    expect(enricher.override?.data?.flags?.ddbimporter?.transferEnchantment).toEqual({
      targetItemName: "Shifting", effectId: "ddbSupShiftEff01", activityId: "ddbSupShiftEnc01",
    });
    expect(makeEnricherData(FeatEnrichers.SuperiorShifting, { name: "Superior Shifting", ddbParser: { isMuncher: true } }).override).toBeNull();
  });

  it("turns Critical Hits against a Juggernaut Plating wearer into normal hits with midi-qol and AC5e", () => {
    const [effect] = makeEnricherData(FeatEnrichers.JuggernautPlating, { name: "Juggernaut Plating" }).effects;
    expect(effect.midiChanges).toEqual([expect.objectContaining({ key: "flags.midi-qol.grants.noCritical.all" })]);
    expect(effect.ac5eChanges).toEqual([expect.objectContaining({ key: "flags.automated-conditions-5e.grants.attack.noCritical", value: "1" })]);
  });

  it("raises Thoughtsinger's telepathy to 120 feet or 10 times the level", () => {
    const [effect] = makeEnricherData(FeatEnrichers.Thoughtsinger, { name: "Thoughtsinger" }).effects;
    expect(effect.changes).toEqual([expect.objectContaining({
      key: "system.traits.languages.communication.telepathy.value", type: "upgrade", value: "max(120, 10 * @details.level)",
    })]);
  });
});

describe("D&D Beyond Drops feat pass", () => {
  const FEAT_ID = 5151;
  const picked = (ability: string, isAction = false) => ({
    isAction,
    ddbParser: { isMuncher: false, ddbDefinition: isAction ? { id: 99, componentId: FEAT_ID } : { id: FEAT_ID } },
    character: {
      choices: { feat: [], choiceDefinitions: [] },
      modifiers: {
        feat: [{ componentId: FEAT_ID, type: "bonus", subType: `${ability.toLowerCase()}-score` }],
        class: [], race: [], background: [], item: [], condition: [],
      },
    },
  });

  it("reads the feat's pick from a DDB action through its componentId", () => {
    const e: any = makeEnricherData(FeatEnrichers.SorrowfulEmbrace, picked("Wisdom", true));
    expect(e.activity.name).toBe("Sorrowful Embrace");
    expect(e.activity.data.save).toEqual({ ability: ["wis"], dc: { calculation: "wis", formula: "" } });
    expect(e.activity.data.damage.onSave).toBe("none");
    expect(e.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 4, bonus: "@abilities.wis.mod", types: ["psychic"] });
    expect(e.additionalActivities).toEqual([]);
  });

  it("builds Domino Strike as a Dexterity save per ability without a pick", () => {
    const e: any = makeEnricherData(FeatEnrichers.DominoStrike, { isAction: true, ddbParser: { isMuncher: true } });
    expect(e.activity.name).toBe("Domino Strike (Strength)");
    expect(e.activity.data.save).toEqual({ ability: ["dex"], dc: { calculation: "str", formula: "" } });
    expect(e.activity.data.damage.onSave).toBe("none");
    expect(e.additionalActivities).toEqual([
      expect.objectContaining({ duplicate: true, overrides: expect.objectContaining({ name: "Domino Strike (Dexterity)" }) }),
    ]);
  });

  it("gives Devilish Aura its own Frightened and Devil's Favor a +2 D20 Test opt-in", () => {
    const e: any = makeEnricherData(FeatEnrichers.InfernalDragoon, { name: "Infernal Dragoon", ...picked("Charisma") });
    expect(e.activity).toMatchObject({ name: "Devilish Aura", activationType: "action", noConsumeTargets: true });
    expect(e.activity.data.save.dc.calculation).toBe("cha");
    expect(e.clearAutoStatusEffect).toBe(true);
    expect(e.addToDefaultAdditionalActivities).toBe(true);
    const [optin, frightened] = e.effects;
    expect(optin.ac5eChanges.map((change: any) => change.key)).toEqual([
      "flags.automated-conditions-5e.attack.bonus",
      "flags.automated-conditions-5e.check.bonus",
      "flags.automated-conditions-5e.save.bonus",
    ]);
    expect(optin.ac5eChanges[0].value).toContain("bonus=2; optin; usesCount=Item.");
    expect(frightened).toMatchObject({ activityTypesMatch: ["save"], statuses: ["Frightened"], options: { expiry: "targetEnd" } });
    expect(makeEnricherData(FeatEnrichers.DevilsFavor, { name: "Devil's Favor", isAction: true }).clearAutoStatusEffect).toBe(true);
  });

  it("sets Devil's Flesh's unarmored, unshielded AC from the pick, or one disabled effect per ability", () => {
    const [flesh] = makeEnricherData(FeatEnrichers.InfernalBulwark, picked("Constitution")).effects;
    expect(flesh.options?.disabled).toBe(false);
    expect(flesh.changes).toEqual([{
      key: "system.attributes.ac.formulas",
      type: "add",
      priority: 20,
      value: { formula: "10 + @abilities.dex.mod + @abilities.con.mod", armored: false, shielded: false },
    }]);
    const unpicked = makeEnricherData(FeatEnrichers.InfernalBulwark, { ddbParser: { isMuncher: true } }).effects;
    expect(unpicked.map((effect) => [effect.name, effect.options?.disabled])).toEqual([
      ["Devil's Flesh (Constitution)", true],
      ["Devil's Flesh (Charisma)", true],
    ]);
  });

  it("gives Vengeful Surge Fire damage and Faerie Time Warp its save and penalties", () => {
    const surge: any = makeEnricherData(FeatEnrichers.VengefulSurge, { isAction: true });
    expect(surge.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 10, types: ["fire"] });
    const warp: any = makeEnricherData(FeatEnrichers.FeyTormentor, picked("Wisdom"));
    expect(warp.activity).toMatchObject({ name: "Faerie Time Warp", activationType: "bonus", addItemConsume: true, targetCount: "3" });
    expect(warp.activity.data.save).toEqual({ ability: ["wis"], dc: { calculation: "wis", formula: "" } });
    expect(warp.effects[0].changes).toEqual([
      expect.objectContaining({ key: "system.attributes.movement.bonus", value: "-10" }),
      expect.objectContaining({ key: "system.attributes.ac.bonus", value: "-2" }),
    ]);
  });

  it("emits the AC5e Prone, Pack, Shadow and Fearless Leap flags", () => {
    const keys = (Enricher: any, options = {}) => (makeEnricherData(Enricher, options) as any).effects.flatMap((effect: any) => (effect.ac5eChanges ?? []).map((change: any) => change.key));
    expect(keys(FeatEnrichers.ProneFighting)).toEqual([
      "flags.automated-conditions-5e.attack.noDisadvantage",
      "flags.automated-conditions-5e.grants.attack.noAdvantage",
    ]);
    const pack = makeEnricherData(FeatEnrichers.PackFighting).effects[0].ac5eChanges ?? [];
    expect(pack.map((change) => change.value)).toEqual([
      expect.stringMatching(/^bonus=1; actionType\.mwak && !!rollingActor\.token && checkNearby\(opponentId, rollingActor\.token\.document\.disposition, 5/),
      expect.stringMatching(/^bonus=1; optin; /),
    ]);
    const shroudAction: any = makeEnricherData(FeatEnrichers.ShroudOfShadows, { isAction: true });
    expect(shroudAction.activity).toMatchObject({ targetType: "self", data: { target: { override: true, template: { type: "" } } } });
    const [shroud, blood] = makeEnricherData(FeatEnrichers.ShadowPact).effects;
    expect(shroud).toMatchObject({ activityMatch: "Shroud of Shadows", changes: [expect.objectContaining({ key: "token.light.dim", value: "5" })] });
    expect(blood.ac5eChanges?.[0]).toMatchObject({ key: "flags.automated-conditions-5e.damage.modifier", value: expect.stringContaining("modifier=r1; optin;") });
    expect(blood.ac5eChanges?.[0].value).toContain("!rollingActor.lightLevel.bright");
    expect(keys(FeatEnrichers.ShadowTrapper)).toEqual(["flags.automated-conditions-5e.attack.advantage"]);
    // DDB's same-name actions merge into these feats, so the action docs build no second copy
    for (const Enricher of [FeatEnrichers.ShadowPact, FeatEnrichers.PackFighting, FeatEnrichers.ProneFighting]) {
      expect(makeEnricherData(Enricher, { isAction: true }).effects).toEqual([]);
    }
    const [leap] = makeEnricherData(FeatEnrichers.FearlessLeap, { isAction: true }).effects;
    expect(leap.options?.expiry).toBe("sourceStart");
    expect(leap.ac5eChanges?.[0].key).toBe("flags.automated-conditions-5e.grants.attack.disadvantage");
    expect(leap.midiChanges?.[0].key).toBe("flags.midi-qol.grants.disadvantage.attack.all");
  });
});

describe("Arcana Unleashed feat pass", () => {
  const FEAT_ID = 6262;
  const picked = (ability: string, name?: string) => ({
    ...(name ? { name } : {}),
    ddbParser: { isMuncher: false, ddbDefinition: { id: FEAT_ID } },
    character: {
      choices: { feat: [], choiceDefinitions: [] },
      modifiers: {
        feat: [{ componentId: FEAT_ID, type: "bonus", subType: `${ability.toLowerCase()}-score` }],
        class: [], race: [], background: [], item: [], condition: [],
      },
    },
  });
  const concentration = (effect: IDDBEffectHint) => [effect.name, effect.options?.disabled, effect.changes?.[0]?.value];

  it("adds the picked score to concentration saves for Persistent Conjuration", () => {
    const effects = makeEnricherData(FeatEnrichers.ConjurationAdept, picked("Charisma", "Conjuration Adept (Wisdom)")).effects;
    expect(effects.map(concentration)).toEqual([["Persistent Conjuration", false, "@abilities.cha.mod"]]);
  });

  it("falls back to the variant's ability, then to one disabled effect per ability", () => {
    const variant = makeEnricherData(FeatEnrichers.ConjurationAdept, { name: "Conjuration Adept (Wisdom)", ddbParser: { isMuncher: true } }).effects;
    expect(variant.map(concentration)).toEqual([["Persistent Conjuration", false, "@abilities.wis.mod"]]);
    const base = makeEnricherData(FeatEnrichers.ConjurationAdept, { name: "Conjuration Adept", ddbParser: { isMuncher: true } }).effects;
    expect(base.map(concentration)).toEqual([
      ["Persistent Conjuration (Intelligence)", true, "@abilities.int.mod"],
      ["Persistent Conjuration (Wisdom)", true, "@abilities.wis.mod"],
      ["Persistent Conjuration (Charisma)", true, "@abilities.cha.mod"],
    ]);
  });

  it("counts Shrouding Spells uses from the picked score, else the spellcasting modifier", () => {
    expect(makeEnricherData(FeatEnrichers.SpellSubterfuge, picked("Intelligence")).override.uses?.max).toBe("@abilities.int.mod");
    expect(makeEnricherData(FeatEnrichers.SpellSubterfuge, { ddbParser: { isMuncher: true } }).override.uses?.max).toBe("@attributes.spell.mod");
  });

  it("gives the riders the official feats' ranges and activation", () => {
    const self = { override: true, value: null, units: "self" };
    const evocation: any = makeEnricherData(FeatEnrichers.EvocationAdept);
    expect(evocation.activity.data.range).toEqual(self);
    expect(evocation.additionalActivities[0].overrides.data.range).toEqual(self);
    const necromancy: any = makeEnricherData(FeatEnrichers.NecromancyAdept);
    expect(necromancy.activity.data.range).toEqual(self);
    expect(necromancy.additionalActivities[0].overrides.data.range).toEqual(self);
    expect((makeEnricherData(FeatEnrichers.DivinationAdept) as any).additionalActivities[0].overrides.data.range).toEqual(self);
    expect((makeEnricherData(FeatEnrichers.ArcaneOverload) as any).activity.data.range.units).toBe("any");
    const [aid]: any[] = makeEnricherData(FeatEnrichers.ArcaneSafeguard).additionalActivities;
    expect(aid.build.activationOverride.type).toBe("special");
    expect(aid.overrides.data.range.units).toBe("any");
  });
});

describe("Uncaptured feats pass", () => {
  it("gives Resolute AC5e save Advantage against any condition the save would apply", () => {
    const [resolute] = makeEnricherData(FeatEnrichers.FreeSwordMercenarysWill).effects;
    expect(resolute).toMatchObject({ name: "Resolute", ac5eOnly: true });
    const change = resolute.ac5eChanges?.[0];
    expect(change?.key).toBe("flags.automated-conditions-5e.save.advantage");
    expect(change?.value).toContain("riderStatuses.charmed");
    expect(change?.value).toContain("riderStatuses.exhaustion");
    expect(change?.value).not.toContain("diseased");
  });

  it("adds Vigilant as a self activity whose effect disadvantages the next attack once", () => {
    const e: any = makeEnricherData(FeatEnrichers.TyroOfTheGauntlet, { name: "Tyro of the Gauntlet" });
    expect(e.addToDefaultAdditionalActivities).toBe(true);
    expect(e.additionalActivities[0]).toMatchObject({
      init: { name: "Vigilant" },
      build: { activationOverride: { type: "special", condition: "When you take the Ready action" } },
      overrides: { targetType: "self" },
    });
    const [vigilant] = e.effects;
    expect(vigilant).toMatchObject({ activityMatch: "Vigilant", options: { expiry: "sourceStart" } });
    expect(vigilant.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.disadvantage", value: "once; 1" });
    expect(vigilant.midiChanges[0].key).toBe("flags.midi-qol.grants.disadvantage.attack.all");
    expect(vigilant.daeSpecialDurations).toEqual(["isAttacked"]);
  });

  it("makes Family First an Initiative opt-in that spends Heroic Inspiration", () => {
    const [family] = makeEnricherData(FeatEnrichers.ZhentarimRuffian).effects;
    const change = family.ac5eChanges?.[0];
    expect(change?.key).toBe("flags.automated-conditions-5e.initiative.advantage");
    expect(change?.value).toContain("optin");
    expect(change?.value).toContain("usesCount=inspiration");
  });

  it("offers Encouraging Song on a Short Rest with a long rest forward to it", () => {
    const e: any = makeEnricherData(FeatEnrichers.Musician);
    expect(e.activity).toMatchObject({ id: "utilityEncSong01", activationType: "shortRest", targetType: "ally" });
    expect(e.activity.data.target.affects.count).toBe("@prof");
    expect(e.additionalActivities[0].overrides).toMatchObject({ activationType: "longRest", data: { activity: { id: "utilityEncSong01" } } });
  });

  it("gives Rallying Cry the official Initiative activation and Proficiency Bonus creatures", () => {
    const e: any = makeEnricherData(FeatEnrichers.RallyingCry, { isAction: true });
    expect(e.activity.activationType).toBe("encounter");
    expect(e.activity.data.range).toMatchObject({ value: "30", units: "ft" });
    expect(e.activity.data.target.affects).toMatchObject({ count: "@prof", type: "creature" });
  });

  it("links Dragon's Terror's Frightened to the save only", () => {
    const cult = makeEnricherData(FeatEnrichers.CultOfTheDragonInitiate, { name: "Cult of the Dragon Initiate" });
    expect(cult.clearAutoStatusEffect).toBe(true);
    expect(cult.effects).toEqual([
      expect.objectContaining({ activityTypesMatch: ["save"], statuses: ["Frightened"], options: expect.objectContaining({ expiry: "sourceEnd" }) }),
    ]);
    expect(makeEnricherData(FeatEnrichers.CultOfTheDragonInitiate, { isAction: true }).effects).toEqual([]);
    expect(makeEnricherData(FeatEnrichers.InspiredByFear, { name: "Inspired by Fear", isAction: true }).clearAutoStatusEffect).toBe(true);
    expect(makeEnricherData(FeatEnrichers.DragonsTerror, { name: "Dragon's Terror", isAction: true }).clearAutoStatusEffect).toBe(true);
  });
});
