import { describe, expect, it } from "vitest";
import {
  actionActivation,
  activationPatch,
  attackPatch,
  damagePatch,
  classLevelVisibility,
  visibilityPatch,
  activitySummon,
  summonBonuses,
  summonBonusesPatch,
  summonMatch,
  summonMatchPatch,
  summonProfile,
  activityTransform,
  transformProfile,
  transformSettings,
  descriptionPatch,
  teleportPatch,
  effectDurationPatch,
  castSpell,
  castSpellPatch,
  activityEnchant,
  enchantRestrictions,
  equipmentRestrictions,
  selfEnchant,
  weaponRestrictions,
  activityActivation,
  activityAttack,
  activityCheck,
  activityConsumption,
  activityDuration,
  durationPatch,
  activityRange,
  activityRoll,
  activitySave,
  activityTarget,
  activityTemplate,
  activityUsesTarget,
  attributeTarget,
  bonusActivation,
  checkPatch,
  consumeTarget,
  consumptionPatch,
  creatureTarget,
  feetRange,
  hitDiceTarget,
  instantDuration,
  itemUsesTarget,
  limitedUses,
  materialTarget,
  meleeSpellAttack,
  meleeWeaponAttack,
  permanentDuration,
  rangePatch,
  rangedSpellAttack,
  rangedWeaponAttack,
  reactionActivation,
  rollPatch,
  savePatch,
  selfRange,
  selfTarget,
  specialActivation,
  specialDuration,
  specialRange,
  spellSlotTarget,
  spellcastingCheck,
  targetPatch,
  templatePatch,
  touchRange,
  unarmedAttack,
  usesPatch,
} from "../../../src/parser/enrichers/data/ActivityShapes";

// The shapes below are the literal blocks enrichers write by hand today, so swapping a literal for
// its builder leaves the generated activity unchanged.

describe("ActivityShapes durations", () => {
  it("instantDuration is the common hand-written instantaneous block", () => {
    expect(instantDuration()).toEqual({ value: "", units: "inst", special: "", override: true });
  });

  it("specialDuration and permanentDuration fill special and units", () => {
    expect(specialDuration("Until you finish a Long Rest")).toEqual({
      value: "", units: "spec", special: "Until you finish a Long Rest", override: true,
    });
    expect(permanentDuration()).toEqual({ value: "", units: "perm", special: "", override: true });
  });

  it("activityDuration keeps the given value and adds concentration only when given", () => {
    expect(activityDuration({ units: "minute", value: "10" })).toEqual({
      value: "10", units: "minute", special: "", override: true,
    });
    expect(activityDuration({ units: "minute", value: "1", concentration: true })).toEqual({
      value: "1", units: "minute", special: "", concentration: true, override: true,
    });
    expect(activityDuration({ units: "inst", concentration: false })).toHaveProperty("concentration", false);
  });

  it("activityDuration adds expiry only when given", () => {
    expect(activityDuration({ units: "minute", value: "1" })).not.toHaveProperty("expiry");
    expect(activityDuration({ units: "minute", value: "1", expiry: "turnEnd" })).toHaveProperty("expiry", "turnEnd");
  });

  it("durationPatch writes only the fields given", () => {
    expect(durationPatch({ value: "1", units: "minute" })).toEqual({ value: "1", units: "minute" });
    expect(durationPatch({ units: "hour", concentration: true, special: undefined })).toEqual({ units: "hour", concentration: true });
  });

  it("activityDuration can leave the block to a spell's own duration", () => {
    expect(activityDuration({ units: "hour", value: "1", override: false })).toHaveProperty("override", false);
  });
});

describe("ActivityShapes activations", () => {
  it("activityActivation defaults value to null and condition to empty, and owns the block", () => {
    expect(activityActivation({ type: "minute", value: 10 })).toEqual({
      type: "minute", value: 10, condition: "", override: true,
    });
    expect(activityActivation({ type: "bonus", condition: "While raging", override: false })).toEqual({
      type: "bonus", value: null, condition: "While raging", override: false,
    });
  });

  it("the action, bonus and reaction shorthands cost one", () => {
    expect(actionActivation()).toEqual({ type: "action", value: 1, condition: "", override: true });
    expect(bonusActivation("After you attack")).toEqual({
      type: "bonus", value: 1, condition: "After you attack", override: true,
    });
    expect(reactionActivation("When you are hit")).toEqual({
      type: "reaction", value: 1, condition: "When you are hit", override: true,
    });
  });

  it("specialActivation has no cost", () => {
    expect(specialActivation("When you hit a creature")).toEqual({
      type: "special", value: null, condition: "When you hit a creature", override: true,
    });
    expect(specialActivation()).toEqual({ type: "special", value: null, condition: "", override: true });
  });

  it("activationPatch writes only the fields given", () => {
    expect(activationPatch({ type: "special", condition: "Start of each turn" })).toEqual({
      type: "special", condition: "Start of each turn",
    });
    expect(activationPatch({ override: true, value: undefined })).toEqual({ override: true });
  });
});

describe("ActivityShapes ranges", () => {
  it("rangePatch writes only the fields given", () => {
    expect(rangePatch({ value: "30", units: "ft" })).toEqual({ value: "30", units: "ft" });
    expect(rangePatch({ override: false, special: undefined })).toEqual({ override: false });
  });

  it("selfRange, touchRange and specialRange own their block", () => {
    expect(selfRange()).toEqual({ value: null, units: "self", special: "", override: true });
    expect(touchRange()).toEqual({ value: null, units: "touch", special: "", override: true });
    expect(specialRange("the creature hit")).toEqual({
      value: null, units: "spec", special: "the creature hit", override: true,
    });
  });

  it("feetRange and activityRange keep the value as given", () => {
    expect(feetRange("30")).toEqual({ value: "30", units: "ft", special: "", override: true });
    expect(feetRange(60)).toEqual({ value: 60, units: "ft", special: "", override: true });
    expect(activityRange({ units: "mi", value: "1", override: false })).toEqual({
      value: "1", units: "mi", special: "", override: false,
    });
  });
});

describe("ActivityShapes rolls and uses", () => {
  it("activityRoll defaults to an unprompted, visible roll", () => {
    expect(activityRoll({ formula: "1d20", name: "Destruction Check" })).toEqual({
      prompt: false, visible: true, formula: "1d20", name: "Destruction Check",
    });
    expect(activityRoll({ formula: "1d4", visible: false })).toEqual({
      prompt: false, visible: false, formula: "1d4", name: "",
    });
  });

  it("rollPatch writes only the fields given", () => {
    expect(rollPatch({ formula: "1d6", name: "Wild Magic" })).toEqual({ formula: "1d6", name: "Wild Magic" });
    expect(rollPatch({ name: "Check", visible: undefined })).toEqual({ name: "Check" });
  });

  it("limitedUses recovers only with a period", () => {
    expect(limitedUses({ max: "1" })).toEqual({ spent: 0, max: "1", recovery: [] });
    expect(limitedUses({ max: "3", period: "dawn" })).toEqual({
      spent: 0, max: "3", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }],
    });
    expect(limitedUses({ max: "1d6", period: "lr", type: "formula", formula: "1d6", spent: 2 })).toEqual({
      spent: 2, max: "1d6", recovery: [{ period: "lr", type: "formula", formula: "1d6" }],
    });
  });

  it("limitedUses takes a recovery list, a consumable's autoDestroy and an activity's override", () => {
    expect(limitedUses({ max: "1", spent: null, recovery: [{ period: "dawn" }, { period: "lr", type: "loseAll" }] })).toEqual({
      spent: null, max: "1", recovery: [
        { period: "dawn", type: "recoverAll", formula: "" },
        { period: "lr", type: "loseAll", formula: "" },
      ],
    });
    expect(limitedUses({ max: "3", autoDestroy: true })).toEqual({ spent: 0, max: "3", recovery: [], autoDestroy: true });
    expect(limitedUses({ max: "1", override: true })).toHaveProperty("override", true);
  });

  it("limitedUses gives a recharge without a formula dnd5e's 6, and keeps a given one", () => {
    expect(limitedUses({ max: "1", period: "recharge" }).recovery).toEqual([{ period: "recharge", type: "recoverAll", formula: "6" }]);
    expect(limitedUses({ max: "1", period: "recharge", formula: "5" }).recovery?.[0]?.formula).toBe("5");
    expect(limitedUses({ max: "1", period: "lr" }).recovery?.[0]?.formula).toBe("");
  });

  it("usesPatch writes only the fields given", () => {
    expect(usesPatch({ max: "2", recovery: [{ period: "sr", type: "recoverAll" }] })).toEqual({
      max: "2", recovery: [{ period: "sr", type: "recoverAll" }],
    });
    expect(usesPatch({ autoDestroy: false, spent: undefined })).toEqual({ autoDestroy: false });
  });
});

describe("ActivityShapes saves", () => {
  it("activitySave takes a fixed DC as the formula with no calculation", () => {
    expect(activitySave({ ability: "wis", dc: 15 })).toEqual({
      ability: ["wis"], dc: { calculation: "", formula: "15" },
    });
  });

  it("activitySave takes a calculation with an empty formula", () => {
    expect(activitySave({ ability: ["str", "dex"], calculation: "spellcasting" })).toEqual({
      ability: ["str", "dex"], dc: { calculation: "spellcasting", formula: "" },
    });
  });

  it("activitySave does not share the caller's ability array", () => {
    const abilities = ["con"];
    const save = activitySave({ ability: abilities, dc: "13" });
    save.ability!.push("str");
    expect(abilities).toEqual(["con"]);
  });
});

describe("ActivityShapes savePatch", () => {
  it("writes only the fields given, so a merge keeps the parsed DC or abilities", () => {
    expect(savePatch({ ability: "con" })).toEqual({ ability: ["con"] });
    expect(savePatch({ ability: ["str", "dex"], calculation: "spellcasting" }))
      .toEqual({ ability: ["str", "dex"], dc: { calculation: "spellcasting" } });
    expect(savePatch({ calculation: "", dc: 15 })).toEqual({ dc: { calculation: "", formula: "15" } });
  });
});

describe("ActivityShapes checks", () => {
  it("activityCheck writes every stored field, a check with no DC by default", () => {
    expect(activityCheck()).toEqual({ ability: "", associated: [], dc: { calculation: "", formula: "" } });
    expect(activityCheck({ ability: "cha", associated: "prf" }))
      .toEqual({ ability: "cha", associated: ["prf"], dc: { calculation: "", formula: "" } });
    expect(activityCheck({ ability: "int", associated: ["inv", "nat"], dc: 10 }))
      .toEqual({ ability: "int", associated: ["inv", "nat"], dc: { calculation: "", formula: "10" } });
  });

  it("activityCheck writes bonus and visible only when given", () => {
    expect(activityCheck({ ability: "dex", associated: "ste", bonus: "1d8", visible: true })).toEqual({
      ability: "dex", associated: ["ste"], dc: { calculation: "", formula: "" }, bonus: "1d8", visible: true,
    });
  });

  it("spellcastingCheck sets the DC from the caster's spellcasting ability", () => {
    expect(spellcastingCheck())
      .toEqual({ ability: "", associated: [], dc: { calculation: "spellcasting", formula: "" } });
    expect(spellcastingCheck("str", "ath"))
      .toEqual({ ability: "str", associated: ["ath"], dc: { calculation: "spellcasting", formula: "" } });
  });

  it("checkPatch writes only the fields given", () => {
    expect(checkPatch({ ability: "dex" })).toEqual({ ability: "dex" });
    expect(checkPatch({ ability: "", associated: ["ath", "acr"] }))
      .toEqual({ ability: "", associated: ["ath", "acr"] });
    expect(checkPatch({ dc: 15 })).toEqual({ dc: { formula: "15" } });
  });
});

describe("ActivityShapes targets", () => {
  it("selfTarget and creatureTarget own their block with an empty template", () => {
    const empty = { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" };
    expect(selfTarget()).toEqual({
      override: true, affects: { type: "self", count: "", choice: false, special: "" }, template: empty,
    });
    expect(creatureTarget()).toEqual({
      override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: empty,
    });
    expect(creatureTarget("2").affects).toEqual({ type: "creature", count: "2", choice: false, special: "" });
  });

  it("activityTarget lays the template over an empty one and adds prompt only when given", () => {
    const target = activityTarget({ type: "creature", template: activityTemplate({ type: "radius", size: "20" }), prompt: false });
    expect(target.template).toEqual({
      count: "", contiguous: false, type: "radius", size: "20", width: "", height: "", units: "ft",
    });
    expect(target.prompt).toBe(false);
    expect(selfTarget()).not.toHaveProperty("prompt");
  });
});

describe("ActivityShapes templates", () => {
  it("activityTemplate writes every stored field and templatePatch only those given", () => {
    expect(activityTemplate()).toEqual({
      count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft",
    });
    expect(activityTemplate({ type: "line", size: "60", width: "5", units: undefined })).toEqual({
      count: "", contiguous: false, type: "line", size: "60", width: "5", height: "", units: "ft",
    });
    expect(templatePatch({ size: "20" })).toEqual({ size: "20" });
    expect(templatePatch()).toEqual({});
  });
});

describe("ActivityShapes targetPatch", () => {
  it("writes only the affects and template fields given", () => {
    expect(targetPatch({ type: "creature", count: "1", override: true }))
      .toEqual({ override: true, affects: { type: "creature", count: "1" } });
    expect(targetPatch({ template: templatePatch({ type: "cone", size: "15", units: "ft" }) }))
      .toEqual({ template: { type: "cone", size: "15", units: "ft" } });
    expect(targetPatch({ prompt: false })).toEqual({ prompt: false });
  });
});

describe("ActivityShapes consumption", () => {
  it("consumeTarget fills dnd5e's target defaults and the shorthands set type and target", () => {
    const blank = { mode: "", formula: "" };
    expect(consumeTarget({ type: "itemUses" })).toEqual({ type: "itemUses", target: "", value: "1", scaling: blank });
    expect(itemUsesTarget()).toEqual(consumeTarget({ type: "itemUses" }));
    expect(itemUsesTarget(-1, "feat:sorcery-points", { scalingMode: "amount", scalingFormula: "2" })).toEqual({
      type: "itemUses", target: "feat:sorcery-points", value: -1, scaling: { mode: "amount", formula: "2" },
    });
    expect(activityUsesTarget("2")).toEqual({ type: "activityUses", target: "", value: "2", scaling: blank });
    expect(spellSlotTarget("1", "1", { scalingMode: "level" }))
      .toEqual({ type: "spellSlots", target: "1", value: "1", scaling: { mode: "level", formula: "" } });
    expect(hitDiceTarget("largest").target).toBe("largest");
    expect(attributeTarget("attributes.exhaustion", "-1"))
      .toEqual({ type: "attribute", target: "attributes.exhaustion", value: "-1", scaling: blank });
    expect(materialTarget("arrow").type).toBe("material");
  });

  it("activityConsumption writes every field, with scaling false, true or a maximum", () => {
    expect(activityConsumption()).toEqual({ scaling: { allowed: false, max: "" }, spellSlot: true, targets: [] });
    expect(activityConsumption({ scaling: true }).scaling).toEqual({ allowed: true, max: "" });
    expect(activityConsumption({ targets: [itemUsesTarget()], scaling: "9", spellSlot: false })).toEqual({
      scaling: { allowed: true, max: "9" }, spellSlot: false, targets: [itemUsesTarget()],
    });
  });

  it("consumptionPatch writes only the fields given", () => {
    expect(consumptionPatch({ scaling: "@item.uses.value" })).toEqual({ scaling: { allowed: true, max: "@item.uses.value" } });
    expect(consumptionPatch({ targets: [] })).toEqual({ targets: [] });
    expect(consumptionPatch({ spellSlot: false, scaling: false })).toEqual({ spellSlot: false, scaling: { allowed: false, max: "" } });
  });
});

describe("ActivityShapes attacks", () => {
  it("activityAttack writes every field and the shorthands set the type and classification", () => {
    expect(activityAttack()).toEqual({
      ability: "", bonus: "", critical: { threshold: undefined }, flat: false, type: { value: "", classification: "" },
    });
    expect(meleeWeaponAttack({ ability: "str", criticalThreshold: 19 })).toEqual({
      ability: "str", bonus: "", critical: { threshold: 19 }, flat: false, type: { value: "melee", classification: "weapon" },
    });
    expect(rangedWeaponAttack().type).toEqual({ value: "ranged", classification: "weapon" });
    expect(meleeSpellAttack().type).toEqual({ value: "melee", classification: "spell" });
    expect(rangedSpellAttack({ ability: "none", bonus: "5", flat: true })).toMatchObject({
      ability: "none", bonus: "5", flat: true, type: { value: "ranged", classification: "spell" },
    });
    expect(unarmedAttack().type).toEqual({ value: "melee", classification: "unarmed" });
  });

  it("attackPatch writes only the fields given, the type fields nested", () => {
    expect(attackPatch({ ability: "dex" })).toEqual({ ability: "dex" });
    expect(attackPatch({ type: "ranged" })).toEqual({ type: { value: "ranged" } });
    expect(attackPatch({ bonus: "2", flat: true, classification: "spell", criticalThreshold: 18 }))
      .toEqual({ bonus: "2", flat: true, critical: { threshold: 18 }, type: { classification: "spell" } });
  });
});

describe("ActivityShapes damagePatch", () => {
  it("writes only the fields given, the critical fields nested", () => {
    const parts = [{ number: 1, denomination: 6, types: ["fire"] }];
    expect(damagePatch({ parts })).toEqual({ parts });
    expect(damagePatch({ parts }).parts).toBe(parts);
    expect(damagePatch({ onSave: "none" })).toEqual({ onSave: "none" });
    expect(damagePatch({ includeBase: false, critical: false })).toEqual({ includeBase: false, critical: { allow: false } });
    expect(damagePatch({ criticalBonus: "1d8" })).toEqual({ critical: { bonus: "1d8" } });
    expect(damagePatch({ criticalBonus: undefined, parts: undefined })).toEqual({});
  });
});

describe("ActivityShapes enchant", () => {
  it("writes the enchant block, self or not", () => {
    expect(selfEnchant()).toEqual({ self: true });
    expect(activityEnchant()).toEqual({ self: false });
  });

  it("fills dnd5e's restriction defaults, the shorthands setting the item type", () => {
    expect(enchantRestrictions()).toEqual({ allowMagical: false, categories: [], properties: [], type: "" });
    expect(weaponRestrictions({ categories: ["natural"], allowMagical: true }))
      .toEqual({ allowMagical: true, categories: ["natural"], properties: [], type: "weapon" });
    expect(equipmentRestrictions({ properties: ["mgc"] }))
      .toEqual({ allowMagical: false, categories: [], properties: ["mgc"], type: "equipment" });
  });

  it("copies the category and property arrays it is given", () => {
    const categories = ["simpleM"];
    weaponRestrictions({ categories }).categories!.push("martialM");
    expect(categories).toEqual(["simpleM"]);
  });
});

describe("ActivityShapes cast spell", () => {
  it("castSpell fills dnd5e's defaults, writing the uuid and ability only when given", () => {
    expect(castSpell()).toEqual({
      challenge: { attack: undefined, save: undefined, override: false },
      level: null,
      properties: ["vocal", "somatic", "material"],
      spellbook: true,
    });
    expect(castSpell({ uuid: "Compendium.x.y.Item.z", ability: "int", level: 3, properties: [], spellbook: false }))
      .toMatchObject({ uuid: "Compendium.x.y.Item.z", ability: "int", level: 3, properties: [], spellbook: false });
    expect(castSpell({ challengeSave: "15", challengeOverride: true }).challenge)
      .toEqual({ attack: undefined, save: "15", override: true });
  });

  it("castSpellPatch writes only the fields given, the challenge fields nested", () => {
    expect(castSpellPatch({ spellbook: false })).toEqual({ spellbook: false });
    expect(castSpellPatch({ level: 3, challengeSave: "15", challengeOverride: true }))
      .toEqual({ level: 3, challenge: { save: "15", override: true } });
  });

  it("copies the default properties list", () => {
    castSpell().properties!.push("concentration");
    expect(castSpell().properties).toEqual(["vocal", "somatic", "material"]);
  });
});

describe("ActivityShapes visibility", () => {
  it("visibilityPatch writes only the fields given, the level fields nested", () => {
    expect(visibilityPatch({ identifier: "ranger" })).toEqual({ identifier: "ranger" });
    expect(visibilityPatch({ minLevel: 5, maxLevel: null })).toEqual({ level: { min: 5, max: null } });
    expect(visibilityPatch({ requireAttunement: true })).toEqual({ requireAttunement: true });
  });

  it("classLevelVisibility gates on a class level range, with no upper limit by default", () => {
    expect(classLevelVisibility("bard", 10)).toEqual({ identifier: "bard", level: { min: 10, max: null } });
    expect(classLevelVisibility("artificer", null, 8)).toEqual({ identifier: "artificer", level: { min: null, max: 8 } });
  });
});

describe("ActivityShapes summon", () => {
  it("activitySummon fills dnd5e's defaults", () => {
    expect(activitySummon()).toEqual({ mode: "", prompt: true });
    expect(activitySummon({ mode: "cr", prompt: false })).toEqual({ mode: "cr", prompt: false });
  });

  it("summonMatch and summonBonuses fill every field", () => {
    expect(summonMatch({ proficiency: true })).toEqual({
      ability: "", attacks: false, disposition: false, proficiency: true, saves: false,
    });
    expect(summonBonuses({ hp: "5 * @item.level" })).toEqual({
      ac: "", attackDamage: "", hd: "", healing: "", hp: "5 * @item.level", saveDamage: "",
    });
  });

  it("summonMatchPatch writes only the match fields given", () => {
    expect(summonMatchPatch({ disposition: true })).toEqual({ disposition: true });
    expect(summonMatchPatch({ attacks: false, proficiency: false, saves: undefined })).toEqual({ attacks: false, proficiency: false });
  });

  it("summonBonusesPatch writes only the bonuses given", () => {
    expect(summonBonusesPatch({ ac: "2", saveDamage: undefined })).toEqual({ ac: "2" });
  });

  it("summonProfile writes the fields given, the level fields nested", () => {
    expect(summonProfile({ uuid: "Compendium.x.y.Actor.z", count: "2" }))
      .toEqual({ uuid: "Compendium.x.y.Actor.z", count: "2" });
    expect(summonProfile({ name: "Beast", cr: "1", minLevel: 3, types: ["beast"] }))
      .toEqual({ name: "Beast", cr: "1", level: { min: 3 }, types: ["beast"] });
  });
});

describe("ActivityShapes transform", () => {
  it("activityTransform fills dnd5e's defaults", () => {
    expect(activityTransform()).toEqual({ customize: false, formless: false, mode: "cr", preset: "" });
    expect(activityTransform({ customize: true, mode: "", preset: "polymorph" }))
      .toEqual({ customize: true, formless: false, mode: "", preset: "polymorph" });
    expect(activityTransform({ mode: "form", formless: true })).toMatchObject({ mode: "form", formless: true });
  });

  it("transformSettings writes only the settings given", () => {
    expect(transformSettings({ keep: ["hp"], tempFormula: undefined, transformTokens: true }))
      .toEqual({ keep: ["hp"], transformTokens: true });
  });

  it("transformProfile writes the fields given, the level fields nested", () => {
    expect(transformProfile({ name: "Crab#16833" })).toEqual({ name: "Crab#16833" });
    expect(transformProfile({ cr: "1", minLevel: 8, maxLevel: null, movement: ["fly"], sizes: [], types: ["beast"] }))
      .toEqual({ cr: "1", level: { min: 8, max: null }, movement: ["fly"], sizes: [], types: ["beast"] });
  });
});

describe("ActivityShapes description and teleport", () => {
  it("descriptionPatch writes only the fields given", () => {
    expect(descriptionPatch({ chatFlavor: "On a hit" })).toEqual({ chatFlavor: "On a hit" });
    expect(descriptionPatch({ chatFlavor: undefined, value: "<p>Text</p>" })).toEqual({ value: "<p>Text</p>" });
  });

  it("teleportPatch writes only the fields given, leaving the world's default unit", () => {
    expect(teleportPatch({ override: true, value: "30" })).toEqual({ override: true, value: "30" });
    expect(teleportPatch({ override: true, units: "ft", value: "" })).toEqual({ override: true, units: "ft", value: "" });
  });

  it("effectDurationPatch writes only the Active Effect duration fields given, nulls included", () => {
    expect(effectDurationPatch({ value: null, expiry: null, expired: null })).toEqual({ value: null, expiry: null, expired: null });
    expect(effectDurationPatch({ value: null, expiry: undefined })).toEqual({ value: null });
    expect(effectDurationPatch({ value: 5, units: "minutes" })).toEqual({ value: 5, units: "minutes" });
  });
});

describe("ActivityShapes returns fresh objects", () => {
  it("never hands two callers the same object", () => {
    const first = instantDuration();
    first.units = "minute";
    expect(instantDuration().units).toBe("inst");
    const target = selfTarget();
    target.template!.type = "radius";
    expect(selfTarget().template!.type).toBe("");
    activityTemplate().size = "30";
    const targets = [itemUsesTarget()];
    activityConsumption({ targets }).targets!.push(activityUsesTarget());
    expect(targets).toHaveLength(1);
    expect(activityTemplate().size).toBe("");
    const associated = ["ath"];
    activityCheck({ associated }).associated!.push("acr");
    expect(associated).toEqual(["ath"]);
  });
});
