// DDBMonsterDamage imports DDBMonsterFeature - mock it to avoid the full chain
vi.mock("../../../src/parser/monster/features/DDBMonsterFeature", () => ({
  default: class DDBMonsterFeature {},
}));

import { DDBMonsterDamage } from "../../../src/parser/monster/features/DDBMonsterDamage";

// =============================================================================
// DAMAGE_EXPRESSION - regex for matching damage in monster descriptions
// =============================================================================
describe("DDBMonsterDamage.DAMAGE_EXPRESSION", () => {
  function firstMatch(text: string) {
    // Reset lastIndex since the regex has the 'g' flag
    DDBMonsterDamage.DAMAGE_EXPRESSION.lastIndex = 0;
    return DDBMonsterDamage.DAMAGE_EXPRESSION.exec(text);
  }

  function allMatches(text: string) {
    DDBMonsterDamage.DAMAGE_EXPRESSION.lastIndex = 0;
    return [...text.matchAll(DDBMonsterDamage.DAMAGE_EXPRESSION)];
  }

  it("matches standard melee: '10 (2d6 + 3) slashing damage'", () => {
    const match = firstMatch("Hit: 10 (2d6 + 3) slashing damage.");
    expect(match).not.toBeNull();
    expect(match!.groups!.dice).toBe("2d6 + 3");
    expect(match!.groups!.type).toBe("slashing");
  });

  it("matches ranged: '5 (1d6 + 2) piercing damage'", () => {
    const match = firstMatch("Hit: 5 (1d6 + 2) piercing damage.");
    expect(match).not.toBeNull();
    expect(match!.groups!.dice).toBe("1d6 + 2");
    expect(match!.groups!.type).toBe("piercing");
  });

  it("captures versatile suffix 'two hands'", () => {
    const match = firstMatch("10 (2d6 + 3) bludgeoning damage if used with two hands");
    expect(match).not.toBeNull();
    expect(match!.groups!.suffix).toContain("two hands");
  });

  it("captures 'saving throw or take' prefix", () => {
    const match = firstMatch("saving throw or take 14 (4d6) fire damage");
    expect(match).not.toBeNull();
    expect(match!.groups!.prefix).toContain("saving throw or take");
    expect(match!.groups!.type).toBe("fire");
  });

  it("captures PB in dice expression", () => {
    const match = firstMatch("7 (1d8 + 3 + PB) slashing damage");
    expect(match).not.toBeNull();
    expect(match!.groups!.dice).toContain("PB");
  });

  it("finds multiple damage matches in one string", () => {
    const matches = allMatches("7 (2d6) fire damage plus 3 (1d6) cold damage");
    expect(matches.length).toBeGreaterThanOrEqual(2);
    const types = matches.map((m) => m.groups!.type);
    expect(types).toContain("fire");
    expect(types).toContain("cold");
  });

  it("matches flat damage without dice: 'plus 3 bludgeoning damage'", () => {
    // Regex requires a prefix (word + space) before the damage number
    const match = firstMatch("plus 3 bludgeoning damage");
    expect(match).not.toBeNull();
    expect(match!.groups!.diceminor).toBe("3");
    expect(match!.groups!.type).toBe("bludgeoning");
  });

  it("reads a flat amount before a dice-less sum: '2 (1 + 1) Slashing damage'", () => {
    const match = firstMatch("Hit: 2 (1 + 1) Slashing damage.");
    expect(match).not.toBeNull();
    expect(match!.groups!.diceminor).toBe("2");
    expect(match!.groups!.dice).toBeUndefined();
    expect(match!.groups!.type).toBe("Slashing");
  });

  it("matches 'fire or cold' compound damage type", () => {
    const match = firstMatch("10 (3d6) fire or cold damage");
    expect(match).not.toBeNull();
    expect(match!.groups!.type).toContain("fire");
  });
});

// =============================================================================
// REGAIN_EXPRESSION - regex for matching healing/regain
// =============================================================================
describe("DDBMonsterDamage.REGAIN_EXPRESSION", () => {
  it("matches 'regains 10 (2d8 + 1) hit points'", () => {
    const match = "The creature regains 10 (2d8 + 1) hit points".match(DDBMonsterDamage.REGAIN_EXPRESSION);
    expect(match).not.toBeNull();
    expect(match![1]).toBe("regains");
    expect(match![2]).toBe("10");
    expect(match![3]).toBe("2d8 + 1");
  });

  it("matches flat 'regains 5 hit points'", () => {
    const match = "regains 5 hit points at the start".match(DDBMonsterDamage.REGAIN_EXPRESSION);
    expect(match).not.toBeNull();
    expect(match![1]).toBe("regains");
    expect(match![2]).toBe("5");
    expect(match![3]).toBeUndefined();
  });

  it("matches dice-only 'regain (2d6) hit points'", () => {
    // Parenthesized form prevents the greedy [0-9]+ group from consuming the dice count
    const match = "regain (2d6) hit points".match(DDBMonsterDamage.REGAIN_EXPRESSION);
    expect(match).not.toBeNull();
    expect(match![1]).toBe("regain");
    expect(match![2]).toBeUndefined();
    expect(match![3]).toBe("2d6");
  });

  it("reads hit points written as \"hp\", with or without the roll's average", () => {
    expect(DDBMonsterDamage.regainPart("The test troll regains 10 hp at the start of its turn.")?.custom?.formula?.replace(/[\s+]/g, "")).toBe("10");
    expect(DDBMonsterDamage.regainPart("The target magically regains 7 2d6 hp.")).toMatchObject({ number: 2, denomination: 6 });
    expect("The test troll regains 10 hpx".match(DDBMonsterDamage.REGAIN_EXPRESSION)).toBeNull();
  });

  it("does not match non-healing text", () => {
    const match = "deals 10 fire damage".match(DDBMonsterDamage.REGAIN_EXPRESSION);
    expect(match).toBeNull();
  });

  it("reads 'regaining' and a roll printed without its average", () => {
    expect(DDBMonsterDamage.regainPart("The test troll gnaws a bone, regaining 1d8 + 2 hit points.")).toMatchObject({ number: 1, denomination: 8, bonus: "2" });
    expect(DDBMonsterDamage.regainPart("The test troll gnaws a bone, regaining 12 (3d6 + 2) hit points.")).toMatchObject({ number: 3, denomination: 6, bonus: "2" });
    // a flat amount is a custom formula
    const flat = DDBMonsterDamage.regainPart("The test troll rolls in the snow, regaining 7 hit points.");
    expect(flat?.custom?.enabled).toBe(true);
    expect(flat?.custom?.formula?.replace(/[\s+]/g, "")).toBe("7");
    expect(flat?.number ?? null).toBeNull();
  });
});

// =============================================================================
// damageMatchSave - detects save-based damage from match groups
// =============================================================================
describe("DDBMonsterDamage.damageMatchSave", () => {
  it("returns truthy when prefix includes 'saving throw'", () => {
    const dmg = { groups: { prefix: "saving throw or take ", suffix: "" } };
    expect(DDBMonsterDamage.damageMatchSave(dmg)).toBeTruthy();
  });

  it("returns truthy when suffix is 'on a failed save'", () => {
    const dmg = { groups: { prefix: "takes ", suffix: "on a failed save" } };
    expect(DDBMonsterDamage.damageMatchSave(dmg)).toBeTruthy();
  });

  it("returns null when prefix is 'and' even with save suffix", () => {
    const dmg = { groups: { prefix: "and ", suffix: "on a failed save" } };
    expect(DDBMonsterDamage.damageMatchSave(dmg)).toBeNull();
  });

  it("returns null when neither save indicator present", () => {
    const dmg = { groups: { prefix: "takes ", suffix: " two hands" } };
    expect(DDBMonsterDamage.damageMatchSave(dmg)).toBeNull();
  });
});

// =============================================================================
// _getDamageTypes - extracts damage types from match text
// =============================================================================
describe("DDBMonsterDamage._getDamageTypes", () => {
  it("extracts single damage type", () => {
    expect(DDBMonsterDamage._getDamageTypes("", "fire")).toEqual(["fire"]);
  });

  it("splits 'fire or cold'", () => {
    const types = DDBMonsterDamage._getDamageTypes("", "fire or cold");
    expect(types).toContain("fire");
    expect(types).toContain("cold");
    expect(types).toHaveLength(2);
  });

  it("extracts from 'damage of a type chosen by' fallback", () => {
    const text = "damage of a type chosen by the caster: acid, cold, fire, lightning, or thunder.";
    const types = DDBMonsterDamage._getDamageTypes(text, "");
    expect(types).toContain("acid");
    expect(types).toContain("cold");
    expect(types).toContain("fire");
    expect(types).toContain("lightning");
    expect(types).toContain("thunder");
    expect(types).toHaveLength(5);
  });

  it("extracts the fallback list when a named creature chooses the type", () => {
    const text = "take 9 (2d8) damage of a type chosen by Testa: acid, cold, or necrotic.";
    expect(DDBMonsterDamage._getDamageTypes(text, "")).toEqual(["acid", "cold", "necrotic"]);
  });

  it("returns empty array for unknown type", () => {
    expect(DDBMonsterDamage._getDamageTypes("", "unknowntype")).toEqual([]);
  });
});

// =============================================================================
// generateDamage - produces the { damageString, damageTypes } parts array that
// DDBMonsterFeature copies into flags.monsterMunch.actionData.damageParts (the
// shape DDBEffectHelper.getMonsterFeatureDamage / over-time effects consume)
// =============================================================================
describe("DDBMonsterDamage.generateDamage (damageParts shape)", () => {
  function makeDamage(hit: string, { isAttack = false, damageModReplace = (s: string) => s }: {
    isAttack?: boolean;
    damageModReplace?: (s: string) => string;
  } = {}) {
    // DAMAGE_EXPRESSION is a shared static regex with the /g flag; earlier tests in
    // this file leave its lastIndex advanced, which matchAll would seed from.
    DDBMonsterDamage.DAMAGE_EXPRESSION.lastIndex = 0;
    const feature = {
      name: "Test",
      isAttack,
      templateType: "monster",
      actionData: {},
      damageModReplace,
    };
    const dmg = new DDBMonsterDamage(hit, { ddbMonsterFeature: feature as any });
    dmg.generateDamage();
    return dmg;
  }

  it("generates a { damageString, damageTypes } part for save-based over-time damage", () => {
    const dmg = makeDamage("the target keeps taking 7 (2d6) fire damage on a failed save");
    expect(dmg.damageParts).toHaveLength(1);
    expect(dmg.damageParts[0].damageString).toBe("2d6");
    expect(dmg.damageParts[0].damageTypes).toContain("fire");
    expect(dmg.damageParts[0].part).toBeDefined(); // I5eDamagePart object
  });

  it("reads no damage from the hit points of a thrown net", () => {
    const dmg = makeDamage("Hit: The target is restrained until it escapes. Dealing 10 slashing damage to the net (AC 11) frees the target.", { isAttack: true });
    expect(dmg.damageParts).toEqual([]);
  });

  it("reads no damage from the hit points of a bola", () => {
    const dmg = makeDamage("Hit: 5 (1d6 + 2) bludgeoning damage, and the target is restrained. Dealing 4 slashing damage to the bola (AC 10) frees it.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["1d6 + 2"]);
  });

  it("keeps the hit's own damage beside a net's hit points", () => {
    const dmg = makeDamage("Hit: 4 (1d4 + 2) piercing damage, and the target is restrained. Dealing 5 slashing damage to the net frees it.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["1d4 + 2"]);
  });

  it("reads no alternative from an amount-less list of damage types", () => {
    const dmg = makeDamage("Trigger: The test beast takes Cold, Fire, or Thunder damage. Response: The test beast lashes out. "
      + "Dexterity Saving Throw: DC 13, one creature within 10 feet. Failure: 7 (2d6) Force damage.");
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["2d6"]);
    expect(dmg.versatileParts).toEqual([]);
  });

  it("reads a type choice whose first roll names no damage as one roll of either type", () => {
    const dmg = makeDamage("Each creature must make a DC 14 Dexterity saving throw, taking 11 (2d10) cold or 11 (2d10) thunder damage (the test beast's choice) on a failed save, or half as much damage on a successful one.");
    expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["2d10", ["cold", "thunder"]]]);
    expect(dmg.versatileParts).toEqual([]);
    expect(dmg.saveParts.map((p) => p.types)).toEqual([["cold", "thunder"]]);
  });

  it("gives a type choice to the roll just before it, not to an earlier roll", () => {
    const dmg = makeDamage("Hit: 7 (2d6) slashing damage plus 7 (2d6) fire or 7 (2d6) cold damage (the test beast's choice).", { isAttack: true });
    expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["2d6", ["slashing"]], ["2d6", ["fire", "cold"]]]);
  });

  it("gives a type choice to the save roll before it, not to the hit", () => {
    const dmg = makeDamage("Hit: 7 (2d6) piercing damage, and the target must succeed on a DC 13 Constitution saving throw or take 7 (2d6) fire damage or 7 (2d6) cold damage (the test beast's choice).", { isAttack: true });
    expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["2d6", ["piercing"]]]);
    expect(dmg.additionalActivities.map((a) => [a.name, a.options?.damageParts?.map((p) => p.types)])).toEqual([
      ["Save vs", [["fire", "cold"]]],
    ]);
  });

  it("keeps a different roll after 'or' as an alternative", () => {
    const dmg = makeDamage("Hit: 10 (2d6 + 3) fire damage or 7 (2d6) cold damage (the test beast's choice) if the beast is bloodied.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageTypes)).toEqual([["fire"]]);
  });

  it("reads a type choice printed without averages as one roll of either type", () => {
    const dmg = makeDamage("The test brute's fists burn or freeze: each punch adds 1d10 fire damage or 1d10 cold damage (included in the attack), the brute's choice.");
    expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["1d10", ["fire", "cold"]]]);
    expect(dmg.versatileParts).toEqual([]);
  });

  it("reads a type choice whose rolls add a modifier as one roll of either type", () => {
    const dmg = makeDamage("Hit: 9 (2d4 + 4) cold damage or (2d4 + 4) acid damage, the test toad's choice.", {
      isAttack: true,
      damageModReplace: (s: string) => s.replace(/\s*\+\s*4$/, " + @mod"),
    });
    expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["2d4 + @mod", ["cold", "acid"]]]);
    expect(dmg.versatileParts).toEqual([]);
  });

  it("reads a type choice named after a parenthetical as one roll of either type", () => {
    const dmg = makeDamage("Hit: 6 (1d6 + 3) slashing damage plus 5 (2d4) fire damage or 5 (2d4) cold damage (included in the attack), the test beast's choice.", { isAttack: true });
    expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["1d6 + 3", ["slashing"]], ["2d4", ["fire", "cold"]]]);
    expect(dmg.versatileParts).toEqual([]);
  });

  it("reads hit damage printed with no space after Hit:", () => {
    const dmg = makeDamage("Hit:1d6 + 4 + the spell's level Piercing damage.");
    expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["1d6 + 4", ["piercing"]]]);
    expect(dmg.levelBonus).toBe(true);
  });

  it("reads save damage that adds this spell's level, in either wording", () => {
    const older = makeDamage("each creature within 5 feet must make a Constitution saving throw. A creature takes 3d6 + this spell’s level cold damage on a failed save, or half as much damage on a successful one.");
    const newer = makeDamage("Constitution Saving Throw: DC equals your spell save DC. Failure: 3d6 plus this spell’s level Cold damage. Success: Half damage.");
    for (const dmg of [older, newer]) {
      expect(dmg.levelBonus).toBe(true);
      expect(dmg.damageParts.map((p) => [p.damageString, p.damageTypes])).toEqual([["3d6", ["cold"]]]);
      expect(dmg.saveParts.map((p) => [p.number, p.denomination, p.types])).toEqual([[3, 6, ["cold"]]]);
    }
  });

  it("keeps the damage type after an unbracketed 'plus your ... modifier'", () => {
    const dmg = makeDamage("Hit: 2d4 + 2 plus your Constitution modifier Piercing damage. If the target is a creature Large or smaller, it must succeed on a Strength saving throw.");
    expect(dmg.damageParts.map((p) => p.damageTypes)).toEqual([["piercing"]]);
    // damageModReplace (identity here) parses this to "2d4 + 2"; the summon adds the modifier
    expect(dmg.damageParts[0].damageString).toBe("2d4 + 2 + your Constitution modifier");
  });

  it("does not end the damage at a 'Damage bonus' in the added text", () => {
    DDBMonsterDamage.DAMAGE_EXPRESSION.lastIndex = 0;
    const match = DDBMonsterDamage.DAMAGE_EXPRESSION.exec("Hit: 1d4 + 2 plus your Rage Damage bonus Piercing damage.");
    expect(match!.groups!.type).toBe("Piercing");
  });

  it("generates a { damageString, damageTypes } part for plain hit damage", () => {
    const dmg = makeDamage("Hit: 10 (2d6 + 3) slashing damage.");
    expect(dmg.damageParts).toHaveLength(1);
    expect(dmg.damageParts[0].damageString).toBe("2d6 + 3");
    expect(dmg.damageParts[0].damageTypes).toContain("slashing");
    expect(dmg.damageParts[0].part).toBeDefined();
  });

  it("folds a damage type choice into the part before it rather than an alternative", () => {
    const dmg = makeDamage("Hit: 19 (2d10 + 8) piercing damage plus 10 (3d6) necrotic damage or (3d6) radiant damage (the son’s choice).");
    expect(dmg.damageParts.map((p) => p.damageTypes)).toEqual([["piercing"], ["necrotic", "radiant"]]);
    expect(dmg.damageParts[1].part.types).toEqual(["necrotic", "radiant"]);
    expect(dmg.versatileParts).toEqual([]);
  });

  it("keeps the condition of an or-alternative for naming its activity", () => {
    const dmg = makeDamage("Hit: 7 (2d6) piercing damage, or 3 (1d6) piercing damage if the swarm has half of its hit points or fewer. The target must make a DC 10 Constitution saving throw.");
    expect(dmg.versatileParts).toHaveLength(1);
    expect(dmg.versatileCondition).toBe("the swarm has half of its hit points or fewer");
  });

  it("splits damage dealt on later turns out of an attack's hit", () => {
    const dmg = makeDamage("Hit: 22 (3d8 + 9) piercing damage. If the target is a Large or smaller creature, it must succeed on a DC 19 Dexterity saving throw or be swallowed by the worm. A swallowed creature is blinded and restrained, and it takes 21 (6d6) acid damage at the start of each of the worm’s turns.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["3d8 + 9"]);
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["6d6"]);
    expect(dmg.recurringParts[0].damageTypes).toEqual(["acid"]);
    expect(dmg.recurringTiming).toBe("turnStart");
    expect(dmg.recurringCondition).toMatch(/^A swallowed creature .* start of each of the worm’s turns\.$/);
  });

  it("takes every roll of a 'takes X and Y at the start of' clause, and only that clause", () => {
    const dmg = makeDamage("Hit: 10 (2d6 + 3) slashing damage. While restrained, a creature takes 7 (2d6) slashing damage and 7 (2d6) necrotic damage at the start of each of the genie’s turns.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["2d6 + 3"]);
    expect(dmg.recurringParts.map((p) => p.damageTypes[0])).toEqual(["slashing", "necrotic"]);
  });

  it("keeps the hit's own roll when a later-turn roll is joined to it", () => {
    const dmg = makeDamage("Hit: 10 (4d4) acid damage and 5 (2d4) acid damage at the end of its next turn.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["4d4"]);
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["2d4"]);
    expect(dmg.recurringTiming).toBe("turnEnd");
  });

  it("splits the damage taken on escaping a hit's grapple out of the hit", () => {
    const dmg = makeDamage("Hit: 8 (1d8 + 4) piercing damage, and the target is grappled (escape DC 13). The hooked target takes 4 (1d8) slashing damage if it tries to escape the hooks.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["1d8 + 4"]);
    expect(dmg.recurringParts.map((p) => [p.damageString, p.damageTypes[0]])).toEqual([["1d8", "slashing"]]);
    expect(dmg.recurringTiming).toBe("special");
    expect(dmg.recurringCondition).toBe("The hooked target takes 4 (1d8) slashing damage if it tries to escape the hooks.");
  });

  it("splits a later-turn roll whose sentence names the turn before the roll", () => {
    const dmg = makeDamage("Hit: The test leech grips the target. Rather than biting again, at the start of each of the leech's turns, the gripped target takes 3 (1d6) necrotic damage.", { isAttack: true });
    expect(dmg.damageParts).toEqual([]);
    expect(dmg.recurringParts.map((p) => [p.damageString, p.damageTypes[0]])).toEqual([["1d6", "necrotic"]]);
    expect(dmg.recurringTiming).toBe("turnStart");
  });

  it("splits a later-turn roll named mid-sentence after the hit's own roll", () => {
    const dmg = makeDamage("Hit: 6 (1d8 + 2) piercing damage, and the test burr sticks to its foe. The burr then makes no attacks of its own, and at the start of each of the burr's turns, that foe takes 5 (1d6 + 2) piercing damage.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["1d8 + 2"]);
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["1d6 + 2"]);
    expect(dmg.recurringTiming).toBe("turnStart");
  });

  it("keeps the printed bonus on a later-turn roll, which rolls with no ability for @mod", () => {
    const dmg = makeDamage("Hit: 6 (1d8 + 2) piercing damage, and the test burr sticks to its foe. The burr then makes no attacks of its own, and at the start of each of the burr's turns, that foe takes 5 (1d6 + 2) piercing damage.", {
      isAttack: true,
      damageModReplace: (s: string) => s.replace(/\s*\+\s*2$/, " + @mod"),
    });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["1d8 + @mod"]);
    expect(dmg.recurringParts.map((p) => p.damageString.replace(/\s/g, ""))).toEqual(["1d6+2"]);
    expect(dmg.recurringParts[0].damageHasMod).toBe(false);
  });

  it("leaves a later-turn roll its save owns to the save", () => {
    const dmg = makeDamage("Hit: 6 (1d8 + 2) piercing damage. At the start of each of its turns, the target must make a DC 12 Constitution saving throw, and it takes 7 (2d6) poison damage if it fails.", { isAttack: true });
    expect(dmg.recurringParts).toEqual([]);
    expect(dmg.saveParts).toEqual([expect.objectContaining({ number: 2, denomination: 6 })]);
  });

  it("does not give a later-turn roll to the save that follows it as well", () => {
    const dmg = makeDamage("Hit: 5 (1d4 + 3) piercing damage. At the start of each of the target's turns, it takes 2 (1d4) necrotic damage, and it can then make a DC 10 Constitution saving throw, ending the effect on itself on a success.", { isAttack: true });
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["1d4"]);
    expect(dmg.saveParts).toEqual([]);
  });

  it("does not give an escape roll after a save to the save as well", () => {
    const dmg = makeDamage("Hit: 8 (1d8 + 4) piercing damage, and the target is grappled (escape DC 13). The target must succeed on a DC 12 Wisdom saving throw or be blinded while grappled. Caught on the test thorns, the target takes 3 (1d6) slashing damage if it escapes.", { isAttack: true });
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["1d6"]);
    expect(dmg.saveParts).toEqual([]);
  });

  it("keeps a hit's turn damage over an escape roll beside it", () => {
    const dmg = makeDamage("Hit: 8 (1d8 + 4) piercing damage, and the target is grappled (escape DC 13). Until the grapple ends, the target takes 7 (2d6) fire damage at the start of each of its turns, and 3 (1d6) piercing damage if it tries to escape.", { isAttack: true });
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["2d6"]);
    expect(dmg.recurringTiming).toBe("turnStart");
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["1d8 + 4"]);
  });

  it("leaves a rider in its own sentence, a save's damage and non-attacks alone", () => {
    const rider = makeDamage("Hit: 2 (1d4) acid damage. At the end of each of its turns, the target must make a DC 10 Constitution saving throw.", { isAttack: true });
    expect(rider.recurringParts).toEqual([]);
    const save = makeDamage("Hit: 6 (1d8 + 2) slashing damage, and the target must succeed on a DC 16 Constitution saving throw or take 5 (2d4) slashing damage at the start of each of its turns.", { isAttack: true });
    expect(save.recurringParts).toEqual([]);
    const trait = makeDamage("While in sunlight, it takes 20 radiant damage at the start of its turn.");
    expect(trait.recurringParts).toEqual([]);
  });

  it("splits a save's later-turn roll out of its failure damage, keeping the first roll", () => {
    const dmg = makeDamage("Strength Saving Throw: DC 14, one creature. Failure: 13 (3d8) Bludgeoning damage. While trapped, the target has the Restrained condition and takes 7 (2d6) Necrotic damage at the start of each of its turns.");
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["3d8"]);
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["2d6"]);
    expect(dmg.recurringTiming).toBe("turnStart");
  });

  it("splits a save's delayed roll at the end of the target's next turn", () => {
    const dmg = makeDamage("Dexterity Saving Throw: DC 14, each creature in a Sphere. Failure: 18 (4d8) Acid damage, and 9 (2d8) Acid damage at the end of the target’s next turn. Success: Half initial damage only.");
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["4d8"]);
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["2d8"]);
    expect(dmg.recurringTiming).toBe("turnEnd");
  });

  it("splits a save's triggered roll with no turn boundary", () => {
    const dmg = makeDamage("Intelligence Saving Throw: DC 15, each creature nearby. Failure: 22 (4d10) Psychic damage. For 1 minute, whenever the target takes the Magic action, it takes 7 (2d6) Psychic damage. Success: Half damage only.");
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["4d10"]);
    expect(dmg.recurringParts.map((p) => p.damageString)).toEqual(["2d6"]);
    expect(dmg.recurringTiming).toBe("special");
  });

  it("moves every roll of a joined later-turn clause, the first included", () => {
    const dmg = makeDamage("The target must succeed on a DC 18 Charisma saving throw or be swallowed. While swallowed, the creature takes 14 (4d6) acid damage and 14 (4d6) force damage at the start of each of the monster's turns.");
    expect(dmg.damageParts).toEqual([]);
    expect(dmg.recurringParts.map((p) => p.damageTypes[0])).toEqual(["acid", "force"]);
  });

  it("finds a joined later-turn clause whose boundary the expression takes into its suffix", () => {
    const text = "The target must succeed on a DC 20 Charisma saving throw or be swallowed, and it takes 14 (4d6) acid damage and 14 (4d6) force damage at the start of each of the monster's turns. If the monster takes 30 damage or more on a single turn, it must succeed on a DC 15 Constitution saving throw.";
    const matches = [...text.matchAll(new RegExp(DDBMonsterDamage.DAMAGE_EXPRESSION))] as any[];
    // the force roll's match ends in "at the start of", leaving nothing after it to test
    expect(matches[1].groups.suffix.trim()).toBe("at the start of");
    expect(DDBMonsterDamage.laterRolls(text, matches).map((m) => m.groups.type)).toEqual(["acid", "force"]);
  });

  it("keeps two rolls of one failure together", () => {
    const dmg = makeDamage("Dexterity Saving Throw: DC 16, each creature in a Cone. Failure: 14 (4d6) Necrotic damage plus 14 (4d6) Psychic damage. Success: Half damage only.");
    expect(dmg.recurringParts).toEqual([]);
  });

  it("reads rolled temporary hit points as a temphp part", () => {
    const dmg = makeDamage("The brawler gains 13 (3d8) Temporary Hit Points.");
    dmg.generateRegain();
    expect(dmg.healingParts).toHaveLength(1);
    expect(dmg.healingParts[0].part).toMatchObject({ number: 3, denomination: 8, types: ["temphp"] });
  });

  it("reads a flat amount of temporary hit points given once", () => {
    const dmg = makeDamage("The test leech drains its host for 9 (2d8) necrotic damage, and the leech gains 4 temporary hit points.");
    dmg.generateRegain();
    expect(dmg.healingParts).toHaveLength(1);
    // a flat amount is a custom formula, as a flat "regains 10 hit points" is
    expect(dmg.healingParts[0].part).toMatchObject({ custom: { enabled: true, formula: "+ 4" }, types: ["temphp"] });
  });

  it("prefers regained hit points and ignores lasting flat temporary hit points", () => {
    const both = makeDamage("The knight regains 10 (3d6) hit points and gains 5 (1d10) temporary hit points.");
    both.generateRegain();
    expect(both.healingParts[0].part.types).toEqual(["healing"]);
    const flat = makeDamage("Anyone under this effect gains 5 temporary hit points at the start of each of their turns.");
    flat.generateRegain();
    expect(flat.healingParts).toEqual([]);
  });

  it("reads a rolled grant over a flat one printed before it", () => {
    const text = "The target gains 3 temporary hit points. The warden gains 5 (1d8) temporary hit points.";
    expect(DDBMonsterDamage.isFlatTempHp(text)).toBe(false);
    expect(DDBMonsterDamage.tempHpPart(text)).toMatchObject({ number: 1, denomination: 8, types: ["temphp"] });
  });

  it("reads the rolled grant's sentence and subject over a flat grant's", () => {
    const text = "If the target is a giant, it gains 3 temporary hit points. The warden gains 5 (1d8) temporary hit points.";
    const sentence = DDBMonsterDamage.tempHpSentence(text);
    expect(sentence).toBe("The warden gains 5 (1d8) temporary hit points.");
    expect(DDBMonsterDamage.beforeTempHp(sentence)).toBe("The warden ");
    const joined = "The target gains 3 temporary hit points and the warden gains 5 (1d8) temporary hit points.";
    expect(DDBMonsterDamage.beforeTempHp(DDBMonsterDamage.tempHpSentence(joined))).toBe("The target gains 3 temporary hit points and the warden ");
  });

  it("records no condition for a two-handed alternative", () => {
    const dmg = makeDamage("Hit: 7 (1d8 + 3) slashing damage, or 8 (1d10 + 3) slashing damage if used with two hands.");
    expect(dmg.versatileCondition).toBe("");
  });

  it("splits a miss clause's roll off the hit", () => {
    const dmg = makeDamage("Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage. Miss: The target takes 3 (1d6) slashing damage.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["1d8 + 3"]);
    expect(dmg.missParts.map((p) => [p.number, p.denomination])).toEqual([[1, 6]]);
    expect(dmg.missLabel).toBe("Miss Damage");
    expect(dmg.missSelf).toBe(false);
  });

  it("reads a hit-or-miss roll the attacker takes as its own", () => {
    const dmg = makeDamage("Ranged Attack Roll: +5, range 60 ft. Hit: 9 (2d8) lightning damage. Hit or Miss: The test drake takes 5 (1d10) force damage.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["2d8"]);
    expect(dmg.missParts.map((p) => [p.number, p.denomination])).toEqual([[1, 10]]);
    expect(dmg.missLabel).toBe("Hit or Miss Damage");
    expect(dmg.missSelf).toBe(true);
  });

  it("reads 'the creature takes' in a miss clause as the target, not the attacker", () => {
    const dmg = makeDamage("Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage. Miss: The creature takes 3 (1d6) slashing damage.", { isAttack: true });
    expect(dmg.missSelf).toBe(false);
  });

  it("keeps the stated save's roll after a hit-or-miss 'make the following saving throw'", () => {
    const dmg = makeDamage("Melee Attack Roll: +6, reach 5 ft. Hit: 9 (2d6 + 2) Bludgeoning damage. Hit or Miss: Each creature in a 10-foot Emanation originating from the target must make the following saving throw. Dexterity Saving Throw: DC 13. Failure: 14 (4d6) Fire damage. Success: Half damage only.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["2d6 + 2"]);
    expect(dmg.saveParts).toMatchObject([{ number: 4, denomination: 6, types: ["fire"] }]);
    expect(dmg.missParts).toEqual([]);
  });

  it("takes no flat number from a miss clause as a roll", () => {
    const dmg = makeDamage("Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage. Miss: The next attack gains a +1 bonus. Option one deals 2 (1d4) acid damage.", { isAttack: true });
    expect(dmg.missParts).toEqual([]);
  });

  it("reads a roll DDB prints in doubled brackets", () => {
    const dmg = makeDamage("Ranged Spell Attack: +5 to hit, range 30 ft., one target. Hit: 10 ((3d6)) necrotic damage.", { isAttack: true });
    expect(dmg.damageParts.map((p) => p.damageString)).toEqual(["3d6"]);
  });
});

describe("DDBMonsterDamage damage modes beside save damage", () => {
  function makeAttack(hit: string) {
    DDBMonsterDamage.DAMAGE_EXPRESSION.lastIndex = 0;
    const feature = { name: "Test", isAttack: true, templateType: "monster", actionData: {}, damageModReplace: (s: string) => s };
    const dmg = new DDBMonsterDamage(hit, { ddbMonsterFeature: feature as any });
    dmg.generateDamage();
    return dmg;
  }

  it("keeps a failed-save roll on the save, off the hit and its modes", () => {
    const dmg = makeAttack("Hit: 7 (1d8 + 3) piercing damage plus 3 (1d6) fire damage if the target is Prone. The target must make a DC 12 Constitution saving throw. On a failed save, it takes 7 (2d6) poison damage.");
    expect(dmg.damageParts.map((part) => part.damageString)).toEqual(["1d8 + 3"]);
    expect(dmg.saveParts).toMatchObject([{ number: 2, denomination: 6, types: ["poison"] }]);
    expect(dmg.damageModes.map((mode) => mode.damageParts.map((part) => part.damageString))).toEqual([["1d8 + 3", "1d6"]]);
  });

  it("reads \"saving throw or take\" as save damage, though the match starts at its prefix", () => {
    const dmg = makeAttack("Hit: 7 (1d8 + 3) piercing damage, or 12 (2d8 + 3) piercing damage if the target is Prone, and the target must succeed on a DC 13 Constitution saving throw or take 10 (3d6) poison damage.");
    expect(dmg.damageParts.map((part) => part.damageString)).toEqual(["1d8 + 3"]);
    expect(dmg.damageModes.map((mode) => mode.damageParts.map((part) => part.damageString))).toEqual([["2d8 + 3"]]);
    expect(dmg.saveParts).toMatchObject([{ number: 3, denomination: 6, types: ["poison"] }]);
  });
});
