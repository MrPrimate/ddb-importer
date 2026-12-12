import DDBDescriptions from "../../../src/parser/lib/DDBDescriptions";

// =============================================================================
// startOrEnd
// =============================================================================
describe("DDBDescriptions.startOrEnd", () => {
  it("detects 'start'", () => {
    expect(DDBDescriptions.startOrEnd("at the start of each of its turns")).toBe("start");
  });

  it("detects 'end'", () => {
    expect(DDBDescriptions.startOrEnd("at the end of each of its turns")).toBe("end");
  });

  it("returns undefined for non-matching text", () => {
    expect(DDBDescriptions.startOrEnd("no matching text here")).toBeUndefined();
  });

  it("is case insensitive", () => {
    expect(DDBDescriptions.startOrEnd("At The Start Of Each turn")).toBe("Start");
  });
});

// =============================================================================
// getDuration
// =============================================================================
describe("DDBDescriptions.getDuration", () => {
  it("parses 'for 1 minute'", () => {
    const result = DDBDescriptions.getDuration("for 1 minute");
    expect(result.type).toBe("minute");
    expect(result.seconds).toBe(60);
    expect(result.minutes).toBe(1);
    expect(result.value).toBe("1");
    expect(result.units).toBe("minute");
  });

  it("parses 'for 10 minute'", () => {
    const result = DDBDescriptions.getDuration("for 10 minute");
    expect(result.seconds).toBe(600);
    expect(result.minutes).toBe(10);
  });

  it("parses 'for 8 hour'", () => {
    const result = DDBDescriptions.getDuration("for 8 hour");
    expect(result.type).toBe("hour");
    expect(result.seconds).toBe(28800);
    expect(result.hours).toBe(8);
  });

  it("parses 'for 1 hour'", () => {
    const result = DDBDescriptions.getDuration("for 1 hour");
    expect(result.seconds).toBe(3600);
  });

  it("reads the cap on a 2024 repeated save as the duration", () => {
    const result = DDBDescriptions.getDuration("The target has the Stunned condition, and it repeats the save at the end of each of its turns, ending the effect on itself on a success. After 10 minutes, it succeeds automatically.");
    expect(result.units).toBe("minute");
    expect(result.seconds).toBe(600);
  });

  it("reads the cap after a turn-end save that ends the condition", () => {
    const result = DDBDescriptions.getDuration("The target has the Poisoned condition. At the end of each of its turns, the target makes a DC 12 Constitution saving throw, ending the condition on a success. After 1 minute, it succeeds automatically.");
    expect(result.seconds).toBe(60);
  });

  it("reads the cap when it follows the automatic success", () => {
    const result = DDBDescriptions.getDuration("The target has the Deafened condition and repeats the save at the end of each of its turns. The target succeeds automatically after 2 minutes.");
    expect(result.seconds).toBe(120);
  });

  it("reads no cap from an automatic success that ends no repeating save", () => {
    const result = DDBDescriptions.getDuration("The glyph flares. After 1 minute, it succeeds automatically on any check to read the glyph.", false);
    expect(result.value).toBeNull();
    expect(result.seconds).toBeNull();
  });

  it("parses 'for 3 round'", () => {
    const result = DDBDescriptions.getDuration("for 3 round");
    expect(result.type).toBe("round");
    expect(result.seconds).toBe(18);
    expect(result.rounds).toBe(3);
  });

  it("counts a turn as six seconds of elapsed time", () => {
    const result = DDBDescriptions.getDuration("for 1 turn");
    expect(result.type).toBe("turn");
    expect(result.turns).toBe(1);
    expect(result.seconds).toBe(6);
  });

  it("parses 'for 1 day'", () => {
    const result = DDBDescriptions.getDuration("for 1 day");
    expect(result.type).toBe("day");
    expect(result.seconds).toBe(86400);
    expect(result.days).toBe(1);
  });

  it("parses 'for 1 year'", () => {
    const result = DDBDescriptions.getDuration("for 1 year");
    expect(result.type).toBe("year");
    expect(result.years).toBe(1);
  });

  it("parses 'for 1 month'", () => {
    const result = DDBDescriptions.getDuration("for 1 month");
    expect(result.type).toBe("month");
    expect(result.months).toBe(1);
  });

  it("parses 'until the end of its next turn' as special", () => {
    const result = DDBDescriptions.getDuration("until the end of its next turn");
    expect(result.type).toBe("special");
    expect(result.units).toBe("spec");
    expect(result.seconds).toBe(6);
    expect(result.rounds).toBe(1);
    expect(result.dae).toContain("turnEnd");
  });

  it("parses 'until the start of your next turn' as special source", () => {
    const result = DDBDescriptions.getDuration("until the start of your next turn");
    expect(result.type).toBe("special");
    expect(result.dae).toContain("turnStartSource");
  });

  it("parses 'until the end of your next turn' as special source", () => {
    const result = DDBDescriptions.getDuration("until the end of your next turn");
    expect(result.type).toBe("special");
    expect(result.dae).toContain("turnEndSource");
  });

  it("parses 'until the end of the target's next turn'", () => {
    const result = DDBDescriptions.getDuration("until the end of the target's next turn");
    expect(result.type).toBe("special");
    expect(result.dae).toContain("turnEnd");
  });

  it("parses 'until the start of its next turn'", () => {
    const result = DDBDescriptions.getDuration("until the start of its next turn");
    expect(result.type).toBe("special");
    expect(result.dae).toContain("turnStart");
  });

  it("returns default 60 seconds when returnDefault=true and no match", () => {
    const result = DDBDescriptions.getDuration("no duration here", true, false);
    expect(result.seconds).toBe(60);
    expect(result.type).toBe("second");
  });

  it("returns null seconds when returnDefault=false and no match", () => {
    const result = DDBDescriptions.getDuration("no duration here", false, false);
    expect(result.seconds).toBeNull();
    expect(result.type).toBeNull();
  });
});

// =============================================================================
// dcParser
// =============================================================================
describe("DDBDescriptions.dcParser", () => {
  it("parses 'DC 18 Strength saving throw or be knocked prone'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 18 Strength saving throw or be knocked prone" });
    expect(result.match).not.toBeNull();
    expect(result.save.dc.formula).toBe("18");
    expect(result.save.ability).toEqual(["str"]);
  });

  it("parses 'DC 14 Constitution saving throw or become poisoned for 1 minute'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 14 Constitution saving throw or become poisoned for 1 minute." });
    expect(result.save.dc.formula).toBe("14");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 12 Constitution saving throw or be poisoned for 1 minute'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 12 Constitution saving throw or be poisoned for 1 minute" });
    expect(result.save.dc.formula).toBe("12");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 15 Wisdom saving throw or be frightened until the end of its next turn'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 15 Wisdom saving throw or be frightened until the end of its next turn." });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["wis"]);
  });

  it("parses 'DC 15 Charisma saving throw or be charmed'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 15 Charisma saving throw or be charmed" });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["cha"]);
  });

  it("parses 'DC 12 Charisma saving throw or become cursed'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 12 Charisma saving throw or become cursed" });
    expect(result.save.dc.formula).toBe("12");
    expect(result.save.ability).toEqual(["cha"]);
  });

  it("parses 'DC 10 Intelligence saving throw or it can't take a reaction'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 10 Intelligence saving throw or it can't take a reaction until the end of its next turn" });
    expect(result.save.dc.formula).toBe("10");
    expect(result.save.ability).toEqual(["int"]);
  });

  it("parses 'DC 15 Constitution saving throw or die'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 15 Constitution saving throw or die." });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 15 Constitution saving throw or gain 1 level of exhaustion'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 15 Constitution saving throw or gain 1 level of exhaustion" });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 20 Constitution saving throw or be paralyzed for 1 minute'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 20 Constitution saving throw or be paralyzed for 1 minute" });
    expect(result.save.dc.formula).toBe("20");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 17 Strength saving throw or be thrown up to 30 feet away'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 17 Strength saving throw or be thrown up to 30 feet away in a straight line" });
    expect(result.save.dc.formula).toBe("17");
    expect(result.save.ability).toEqual(["str"]);
  });

  it("parses 'DC 13 Constitution saving throw or lose the ability to use reactions'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 13 Constitution saving throw or lose the ability to use reactions until the start of the weird's" });
    expect(result.save.dc.formula).toBe("13");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 20 Strength saving throw or be pulled up to 25 feet toward the balor'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 20 Strength saving throw or be pulled up to 25 feet toward the balor." });
    expect(result.save.dc.formula).toBe("20");
    expect(result.save.ability).toEqual(["str"]);
  });

  it("parses 'DC 15 Constitution saving throw or have disadvantage on its attack rolls'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 15 Constitution saving throw or have disadvantage on its attack rolls until the end of its next turn" });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 11 Constitution saving throw or be poisoned until the end of the target's next turn'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 11 Constitution saving throw or be poisoned until the end of the target's next turn." });
    expect(result.save.dc.formula).toBe("11");
    expect(result.save.ability).toEqual(["con"]);
  });

  it("parses 'DC 14 Wisdom saving throw or be frightened of the quori for 1 minute'", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 14 Wisdom saving throw or be frightened of the quori for 1 minute." });
    expect(result.save.dc.formula).toBe("14");
    expect(result.save.ability).toEqual(["wis"]);
  });

  it("parses new 2024 [[/save]] format", () => {
    const result = DDBDescriptions.dcParser({ text: "[[/save Strength 15 format=long]] or be knocked prone" });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["str"]);
  });

  it("parses damage+condition combo (rawDamageConditionSearch)", () => {
    const result = DDBDescriptions.dcParser({
      text: "DC 15 Constitution saving throw or take 10 (3d6) necrotic damage and be frightened for 1 minute",
    });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["con"]);
    expect(result.damageAndSave).toBe(true);
    expect(result.damage.type).toBe("necrotic");
    expect(result.damage.value).toBe("3d6");
  });

  it("parses new-format 'Wisdom saving throw: DC 15'", () => {
    const result = DDBDescriptions.dcParser({
      text: "Wisdom saving throw: DC 15. Failure: The target has the frightened for 1 minute",
    });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["wis"]);
  });

  it("parses 'the target has the X condition' format", () => {
    const result = DDBDescriptions.dcParser({ text: "the target has the poisoned condition" });
    expect(result.match).not.toBeNull();
  });

  it("parses spellcasting DC reference", () => {
    const result = DDBDescriptions.dcParser({ text: "a Wisdom saving throw against your spell save DC" });
    expect(result.save.ability).toEqual(["wis"]);
    expect(result.save.dc.calculation).toBe("spellcasting");
  });

  it("returns null match for non-matching text", () => {
    const result = DDBDescriptions.dcParser({ text: "The creature takes 2d6 fire damage." });
    expect(result.match).toBeNull();
    expect(result.save.dc.formula).toBe("");
    expect(result.save.ability).toEqual([]);
  });

  it("returns empty damage for non-damage saves", () => {
    const result = DDBDescriptions.dcParser({ text: "DC 15 Wisdom saving throw or be frightened" });
    expect(result.damageAndSave).toBe(false);
    expect(result.damage.type).toBeNull();
    expect(result.damage.value).toBeNull();
  });
});

// =============================================================================
// parseStatusCondition
// =============================================================================
describe("DDBDescriptions.parseStatusCondition", () => {
  it("leaves duration.value null (not NaN) when the condition has no duration phrase", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "DC 15 Strength saving throw or be knocked prone" });
    expect(result.success).toBe(true);
    expect(Number.isNaN(result.duration.value)).toBe(false);
    expect(result.duration.value).toBeNull();
  });

  it.each([
    ["fall unconscious", "Each creature in that area must succeed on a DC 13 Constitution saving throw or fall unconscious for 10 minutes.", 10],
    ["fall asleep and remain unconscious", "The target must succeed on a DC 12 Wisdom saving throw or fall asleep and remain unconscious for 1 minute.", 1],
  ])("reads 'or %s' as Unconscious", (_label, text, minutes) => {
    const result = DDBDescriptions.parseStatusCondition({ text });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("unconscious");
    expect(result.duration).toEqual({ value: minutes, units: "minutes" });
  });

  it("parses a numeric duration.value when a duration phrase is present", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "DC 14 Constitution saving throw or be poisoned for 1 minute" });
    expect(result.success).toBe(true);
    expect(result.duration.value).toBe(1);
    expect(result.duration.units).toBe("minutes");
  });

  it.each([
    ["damage with a modifier before the condition", "Each creature must succeed on a DC 15 Intelligence saving throw or take 22 (4d8 + 4) psychic damage and be stunned for 1 minute.", "stunned", "15"],
    ["damage followed by falling prone", "Each creature nearby must succeed on a DC 13 Dexterity saving throw or take 7 (2d6) bludgeoning damage and fall prone.", "prone", "13"],
    ["a hit that grapples with no save", "Hit: 13 (2d8 + 4) bludgeoning damage, and the target is grappled (escape DC 16).", "grappled", ""],
  ])("reads %s", (_label, text, condition, dc) => {
    const result = DDBDescriptions.parseStatusCondition({ text });
    expect(result.success).toBe(true);
    expect(result.condition).toBe(condition);
    expect(result.save.dc?.formula).toBe(dc);
  });

  // monster stat block wordings: a character feature with many activities would link one option's
  // condition to all of them, so these are read with the monster-only fallbacks
  const monsterWordings: [string, string, string, string][] = [
    ["a condition after the damage in an 'On a failure' clause", "Each creature must make a DC 16 Constitution saving throw. On a failure, a creature takes 31 (9d6) thunder damage and is deafened for 1 hour.", "deafened", ""],
    ["a 2024 failure that adds conditions with 'plus'", "Dexterity Saving Throw: DC 20, one creature. Failure: 56 (8d10 + 12) Piercing damage plus the Grappled and Restrained conditions (escape DC 20).", "grappled", "20"],
  ];
  it.each(monsterWordings)("reads %s for a monster", (_label, text, condition, dc) => {
    const result = DDBDescriptions.parseStatusCondition({ text, fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe(condition);
    expect(result.save.dc?.formula).toBe(dc);
  });
  it.each(monsterWordings)("leaves %s to monsters", (_label, text, condition) => {
    const result = DDBDescriptions.parseStatusCondition({ text });
    expect(result.success && result.condition === condition).toBe(false);
  });

  it.each([
    ["'While X in this way' after the condition", "The target must succeed on a DC 13 Wisdom saving throw or have the charmed condition until the end of its next turn. While charmed in this way, the target has the incapacitated condition.", "charmed", ["incapacitated"]],
    ["'is Y while X in this way'", "The target must succeed on a DC 11 Constitution saving throw or be poisoned for 1 hour, and is paralyzed while poisoned in this way.", "poisoned", ["paralyzed"]],
    ["a joined pair of conditions", "The target must succeed on a DC 17 Constitution saving throw or have the poisoned and paralyzed conditions for 1 minute.", "poisoned", ["paralyzed"]],
    ["'is X and Y'", "Each creature must succeed on a DC 14 Dexterity saving throw. On a failed save, the creature is blinded and restrained until the end of its next turn.", "blinded", ["restrained"]],
    ["'While it is X' naming the subject first", "Charisma Saving Throw: DC 12, one creature. Failure: The target has the Charmed condition. While it is Charmed, it has the Stunned condition.", "charmed", ["stunned"]],
    ["'is also Y'", "The target must succeed on a DC 14 Constitution saving throw or be poisoned for 1 minute. While poisoned in this way, the target is also paralyzed.", "poisoned", ["paralyzed"]],
    ["'or be X and Y'", "Each creature in the cloud must succeed on a DC 11 Intelligence saving throw or be charmed and frightened for 1 hour.", "charmed", ["frightened"]],
    ["nothing from a later save's pair", "Each creature nearby must succeed on a DC 14 Dexterity saving throw or be knocked prone. When the test beetle lands, each creature under it must make a DC 14 Strength saving throw. On a failed save, a creature is knocked prone and restrained.", "prone", []],
    ["'or be knocked X and Y'", "The target must succeed on a DC 15 Strength saving throw or be knocked prone and restrained by the test vine until the end of its next turn.", "prone", ["restrained"]],
    ["nothing from 'or be X and' a verb", "The target must succeed on a DC 15 Wisdom saving throw or be frightened and drop whatever it is holding until the end of its next turn.", "frightened", []],
    ["'The X target is Y'", "The target must succeed on a DC 12 Wisdom saving throw or be charmed until the end of the test sprite's next turn. The charmed target is stunned.", "charmed", ["stunned"]],
    ["nothing from 'If the X target is Y'", "The target must succeed on a DC 12 Wisdom saving throw or be frightened for 1 minute. If the frightened target is cursed by the test ghost, it also loses its reactions.", "frightened", []],
    ["nothing from 'Whenever the X target is Y'", "The target must succeed on a DC 12 Wisdom saving throw or be charmed for 1 minute. Whenever the charmed target is unconscious, a bell rings.", "charmed", []],
    ["nothing from a later 'the X target is Y'", "The target must succeed on a DC 12 Wisdom saving throw or be charmed for 1 minute. After three rounds, the charmed target is stunned.", "charmed", []],
    ["'The X target is Y' after a non-condition one", "The target must succeed on a DC 12 Wisdom saving throw or be charmed for 1 minute. The charmed target is friendly to the test sprite. The charmed target is also incapacitated.", "charmed", ["incapacitated"]],
    ["'The X target is Y' opening a paragraph", "<p>The target must succeed on a DC 12 Wisdom saving throw or be charmed for 1 minute (as if concentrating on a spell)</p><p>The charmed target is incapacitated and wanders toward the test sprite.</p>", "charmed", ["incapacitated"]],
    ["nothing from a later stage's 'The X target'", "Wisdom Saving Throw: DC 12. First Failure: The target has the Charmed condition. Second Failure: The charmed target has the Stunned condition.", "charmed", []],
    ["nothing from an emphasised later stage's 'The X target'", "<p>Wisdom Saving Throw: DC 12. <strong>First Failure:</strong> The target has the Charmed condition. <strong>Second Failure:</strong> The charmed target has the Stunned condition.</p>", "charmed", []],
    ["nothing from a 'fails by 5 or more' clause", "Constitution Saving Throw: DC 12. Failure: The target has the Poisoned condition for 1 hour. If the saving throw fails by 5 or more, the target also has the Unconscious condition while Poisoned in this way.", "poisoned", []],
  ])("adds the rider from %s", (_label, text, condition, riders) => {
    const result = DDBDescriptions.parseStatusCondition({ text });
    expect(result.condition).toBe(condition);
    expect(result.riderStatuses).toEqual(riders);
  });

  describe("a grapple that also restrains carries Restrained as a rider", () => {
    it.each([
      ["2024 hit rider", "Hit: 23 (4d6 + 9) Slashing damage. If the target is a Huge or smaller creature, it has the Grappled condition (escape DC 19) from both talons, and it has the Restrained condition until the grapple ends."],
      ["2024 save failure", "Strength Saving Throw: DC 15, one Medium or smaller creature. Failure: 8 (1d6 + 5) Bludgeoning damage. The target has the Grappled condition (escape DC 13), and it has the Restrained condition until the grapple ends."],
      ["2024 leading clause", "Hit: 36 (4d12 + 10) Piercing damage, and the target has the Grappled condition (escape DC 20). Until the grapple ends, the target has the Restrained condition and can\u2019t teleport."],
    ])("%s", (_label, text) => {
      const result = DDBDescriptions.parseStatusCondition({ text });
      expect(result.success).toBe(true);
      expect(result.condition).toBe("grappled");
      expect(result.riderStatuses).toEqual(["restrained"]);
    });

    it("a grapple that suffocates carries Suffocation, through DDB's id;label markup too", () => {
      const grapple = DDBDescriptions.parseStatusCondition({ text: "Hit: 10 (1d10 + 5) Bludgeoning damage. If the target is a Large or smaller creature, it has the Grappled condition (escape DC 15). Until the grapple ends, the target is suffocating." });
      expect(grapple.condition).toBe("grappled");
      expect(grapple.riderStatuses).toEqual(["suffocation"]);
      const restrained = DDBDescriptions.parseStatusCondition({ text: "Failure: 13 (2d6 + 6) Bludgeoning damage, and the target has the Restrained condition. While Restrained, the target is suffocation;suffocating." });
      expect(restrained.condition).toBe("restrained");
      expect(restrained.riderStatuses).toEqual(["suffocation"]);
    });

    it("a plain grapple has no rider", () => {
      const result = DDBDescriptions.parseStatusCondition({ text: "Hit: 8 (1d8 + 4) Bludgeoning damage. If the target is a Medium or smaller creature, it has the Grappled condition (escape DC 14)." });
      expect(result.condition).toBe("grappled");
      expect(result.riderStatuses).toEqual([]);
    });
  });

  it("reads a condition applied by a hit rider without a subject", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Hit: 4 (1d6 + 1) Piercing damage. If the target is a Medium or smaller creature and the boar moved 20+ feet straight toward it immediately before the hit, the target takes an extra 3 (1d6) Piercing damage and has the Prone condition." });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("prone");
  });
});

// =============================================================================
// featureBasics
// =============================================================================
describe("DDBDescriptions.featureBasics", () => {
  it("detects melee weapon attack", () => {
    const result = DDBDescriptions.featureBasics({ text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target." });
    expect(result.properties.isAttack).toBe(true);
    expect(result.properties.meleeAttack).toBe(true);
    expect(result.properties.weaponAttack).toBe(true);
    expect(result.properties.spellAttack).toBe(false);
    expect(result.properties.toHit).toBe(5);
  });

  it("detects ranged spell attack", () => {
    const result = DDBDescriptions.featureBasics({ text: "Ranged Spell Attack: +7 to hit, range 120 ft., one target." });
    expect(result.properties.isAttack).toBe(true);
    expect(result.properties.rangedAttack).toBe(true);
    expect(result.properties.spellAttack).toBe(true);
    expect(result.properties.weaponAttack).toBe(false);
    expect(result.properties.toHit).toBe(7);
  });

  it("does not read a check that ends a restraint as the feature's save", () => {
    const result = DDBDescriptions.featureBasics({ text: "Ranged Weapon Attack: +5 to hit, range 30/60 ft., one creature. Hit: The target is restrained by sticky threads. As an action, the restrained target can make a DC 12 Strength check, bursting the threads on a success." });
    expect(result.properties.isSave).toBe(false);
  });

  it("reads a check the feature imposes as its save", () => {
    const result = DDBDescriptions.featureBasics({ text: "Each creature within 10 feet of the test ogre must succeed on a DC 12 Strength check or be knocked prone." });
    expect(result.properties.isSave).toBe(true);
    expect(result.save.ability).toEqual(["str"]);
  });

  it("detects melee or ranged weapon attack", () => {
    const result = DDBDescriptions.featureBasics({ text: "Melee or Ranged Weapon Attack: +6 to hit" });
    expect(result.properties.isAttack).toBe(true);
    expect(result.properties.meleeAttack).toBe(true);
    expect(result.properties.rangedAttack).toBe(true);
    expect(result.properties.toHit).toBe(6);
  });

  it("detects negative to-hit bonus", () => {
    const result = DDBDescriptions.featureBasics({ text: "Melee Weapon Attack: -1 to hit" });
    expect(result.properties.toHit).toBe(-1);
  });

  it("detects summon attack with spell attack modifier", () => {
    const result = DDBDescriptions.featureBasics({ text: "Melee Weapon Attack: Bonus equals your spell attack modifier" });
    expect(result.properties.isAttack).toBe(true);
    expect(result.properties.isSummonAttack).toBe(true);
    expect(result.properties.yourSpellAttackModToHit).toBe(true);
  });

  it("detects summon attacks whose bonus is the summoner's ability modifier", () => {
    for (const text of [
      "Melee Attack Roll: Bonus equals your Constitution modifier plus your PB, reach 5 ft.",
      "Melee Attack Roll: Bonus equals your attack modifier using Strength, reach 5 ft.",
    ]) {
      const result = DDBDescriptions.featureBasics({ text });
      expect(result.properties).toMatchObject({ isAttack: true, isSummonAttack: true, yourSpellAttackModToHit: true });
      expect(result.properties.meleeAttack).toBe(true);
    }
  });

  it("reads a companion save whose DC is 8 plus the summoner's modifier and PB", () => {
    const result = DDBDescriptions.featureBasics({ text: "Hit: 2d4 + 2 plus your Constitution modifier Piercing damage. If the target is a creature Large or smaller, it must succeed on a Strength saving throw (DC equals 8 plus your Constitution modifier and PB) or one of the following effects of your choice occur." });
    expect(result.properties.isSummonSave).toBe(true);
    expect(result.save.ability).toEqual(["str"]);
    expect(result.save.dc.calculation).toBe("spellcasting");
  });

  it("detects PB to attack", () => {
    const result = DDBDescriptions.featureBasics({ text: "Melee Weapon Attack: +4 plus PB to hit" });
    expect(result.properties.pbToAttack).toBe(true);
  });

  it("detects saving throw with DC", () => {
    const result = DDBDescriptions.featureBasics({ text: "Each creature must make a DC 15 Wisdom saving throw or be frightened." });
    expect(result.properties.isSavingThrow).toBe(true);
    expect(result.properties.isSave).toBe(true);
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["wis"]);
  });

  // The primary save is whichever the text states FIRST, not whichever printing's word order
  // the parser happens to try first. See DDBDescriptions.firstMatch.
  describe("picks the save its text states first", () => {
    it("takes the 2024 wording when the 2014 wording is a trailing clause", () => {
      // Behir (2024) Swallow: the DC 14 Con throw is the BEHIR's, to regurgitate its meal
      const result = DDBDescriptions.featureBasics({ text: "Swallow. Dexterity Saving Throw: DC 18, one Large or "
        + "smaller creature Grappled by the behir. Failure: 17 (5d6) Piercing damage. If the behir takes 30 damage or "
        + "more on a single turn from the swallowed creature, the behir must succeed on a DC 14 Constitution saving "
        + "throw at the end of that turn or regurgitate the creature." });
      expect(result.save.ability).toEqual(["dex"]);
      expect(result.save.dc.formula).toBe("18");
    });

    it("takes the 2014 wording when it comes first", () => {
      const result = DDBDescriptions.featureBasics({ text: "Each creature must make a DC 15 Wisdom saving throw. A "
        + "creature that fails repeats the roll at the end of its turns. Constitution Saving Throw: DC 12 to end the "
        + "effect early." });
      expect(result.save.ability).toEqual(["wis"]);
      expect(result.save.dc.formula).toBe("15");
    });

    it("prefers a save over a later escape check", () => {
      // Florivore Dig In: the Strength check is the escape DC, not the feature's save
      const result = DDBDescriptions.featureBasics({ text: "Dig In. Constitution Saving Throw: DC 15, one creature "
        + "within 5 feet. Failure: 3 (1d6) Piercing damage, and the target has the Grappled condition (escape DC 15 "
        + "Strength check)." });
      expect(result.save.ability).toEqual(["con"]);
      expect(result.save.dc.formula).toBe("15");
    });

    // the escape is built as its own "Escape Check" activity, so it is no save for the feature
    it("does not treat a lone escape check as a save", () => {
      const result = DDBDescriptions.featureBasics({ text: "The target is restrained. A creature can free itself by "
        + "succeeding on a DC 12 Strength check." });
      expect(result.properties.isSave).toBe(false);
    });

    it.each([
      ["a detach check", "Hit: The test leech attaches to the target. A creature can detach the leech by making a successful DC 12 Strength check as an action."],
      ["a 'Doing so requires' check", "A creature within 5 feet of the test ooze can take an action to pull a creature out of it. Doing so requires a successful DC 12 Strength check."],
      ["a 'This takes an action' check", "A creature within 5 feet of the test sludge can pull a creature out of it. This takes an action and requires a successful DC 12 Strength check."],
      ["a scrape-off check", "As an action, a creature within reach of the test tick can scrape it off, doing so with a successful DC 14 Strength check."],
      ["a pry-out check", "A creature can take its action to pry the target out of the test maw by succeeding on a DC 13 Strength check."],
      ["a cut-off check", "A creature can take its action to cut off the test vine by succeeding on a DC 12 Strength check while holding an edged weapon."],
      ["a break-a-tendril check", "A creature within 5 feet can take an action to break a tendril with a successful DC 15 Strength check."],
    ])("does not treat %s as a save", (_label, text) => {
      expect(DDBDescriptions.featureBasics({ text }).properties.isSave).toBe(false);
    });

    it.each([
      ["check", "A swallowed creature is no longer grappled and takes 7 (2d6) acid damage at the start of each of the test worm's turns."
        + "If the test worm takes 20 damage or more on a single turn, it must succeed on a DC 15 Constitution check at the end of that turn or regurgitate the creature."],
      ["saving throw", "The test worm makes one Bite attack against a creature it is grappling. While swallowed, the target is blinded and restrained. "
        + "If the test worm takes 20 damage or more on a single turn, it must succeed on a DC 15 Constitution saving throw at the end of that turn or regurgitate the creature."],
      ["roll of a feature that pulls the creature into its body", "The test tree pulls a grappled creature into its hollow body. "
        + "If the test tree takes 15 damage or more on a single turn, it must succeed on a DC 13 Constitution saving throw or regurgitate the creature."],
      ["saving throw with an adverb", "The test worm swallows a creature it is grappling. "
        + "If the test worm takes 20 lightning damage, it must succeed on a DC 15 Constitution saving throw or immediately regurgitate the creature."],
    ])("does not read the swallower's regurgitation %s as the feature's save", (_label, text) => {
      expect(DDBDescriptions.featureBasics({ text }).properties.isSave).toBe(false);
    });

    it("keeps a target's save to spit out a thing it swallowed", () => {
      const result = DDBDescriptions.featureBasics({ text: "The target swallows a test seed. It must succeed on a DC 13 "
        + "Constitution saving throw or regurgitate the seed." });
      expect(result.properties.isSave).toBe(true);
      expect(result.save.dc.formula).toBe("13");
    });

    it("keeps the regurgitation roll of a trait that swallows nothing itself as its save", () => {
      const result = DDBDescriptions.featureBasics({ text: "If the test worm takes cold damage, it must succeed on a DC 13 "
        + "Constitution saving throw or immediately regurgitate all swallowed creatures." });
      expect(result.properties.isSave).toBe(true);
      expect(result.save.dc.formula).toBe("13");
    });

    it("keeps a release sentence whole across an initialism", () => {
      const [check] = DDBDescriptions.parseChecks("A creature can free itself from the D.C. snare with a successful DC 12 Strength check.");
      expect(check.release).toBe(true);
    });

    it("reads a 2014 save that offers two abilities", () => {
      const result = DDBDescriptions.featureBasics({ text: "Each creature in the test beast's space must succeed on a "
        + "DC 15 Strength or Dexterity saving throw (target's choice) or take 9 (2d8) bludgeoning damage and be knocked prone." });
      expect(result.properties.isSave).toBe(true);
      expect(result.save.ability).toEqual(["str", "dex"]);
      expect(result.save.dc.formula).toBe("15");
    });

    it.each([
      "Each creature in the test beast's space must succeed on a DC 15 Strength or Dexterity saving throw or take 9 (2d8) bludgeoning damage. On a successful save, the creature takes only half the damage and is pushed 5 feet.",
      "Each creature within 10 feet must make a DC 12 Constitution saving throw, taking 7 (2d6) cold damage on a failed save. On a success, a creature takes half the damage and isn't slowed.",
      "Each creature in the line must make a DC 13 Dexterity saving throw. On a failed save, a creature takes 10 (3d6) fire damage. On a successful one, it takes half as much fire damage.",
    ])("reads half damage from a success sentence of its own: %s", (text) => {
      const result = DDBDescriptions.featureBasics({ text });
      expect(result.properties.halfDamage).toBe(true);
      expect(result.save.half).toBe(true);
    });

    it.each([
      "The test golem fires a bolt. The target must make a DC 14 Dexterity saving throw, taking 9 (2d8) lightning damage on a failed save, or half as much damage on a successful save.",
      "The test witch flings ice. The target must make a DC 13 Dexterity saving throw, taking 5 (2d4) cold damage on a failed save and half as much damage on a successful one.",
    ])("reads inline half damage worded with a successful save: %s", (text) => {
      expect(DDBDescriptions.featureBasics({ text }).properties.halfDamage).toBe(true);
    });

    it.each([
      "The test wyrm spits. The target must make a DC 14 Dexterity saving throw, taking 11 (2d10) fire damage on a failed save, or half as much on a success.",
      "Each creature in the test bog must make a DC 12 Dexterity saving throw, taking 5 (2d4) cold damage and being slowed on a failed save, or half as much damage and not being slowed on a successful one.",
      "Each creature in the test rockfall must make a DC 12 Strength saving throw, taking 7 (2d6) bludgeoning damage and falling prone on a failed save, or taking half as much damage and not falling prone on a successful one.",
      "The target must succeed on a DC 13 Strength saving throw or take 10 (3d6) bludgeoning damage. If the saving throw is successful, the target takes half the bludgeoning damage and is not lifted.",
      "Each creature that can hear the test bird must make a DC 12 Wisdom saving throw or take 7 (2d6) psychic damage. On a success the creature takes half as much damage.",
      "Wisdom Saving Throw: DC 11, each creature in a 10-foot Emanation originating from the test owl. Failure : 4 (1d8) Psychic damage. Success : Half damage.",
      "Dexterity Saving Throw: DC 12, one creature. Failure: 7 (2d6) Fire damage, and 3 (1d6) Fire damage at the start of its next turn. Success: Half the initial damage only.",
      "Strength or Dexterity Saving Throw (target's choice): DC 16, each creature in the line. Failure: 9 (2d8) Bludgeoning damage. On a success, a creature takes half as much damage.",
    ])("reads half damage from other success wordings: %s", (text) => {
      expect(DDBDescriptions.featureBasics({ text }).save.half).toBe(true);
    });

    it("reads half damage stated before a later DC save of another creature", () => {
      const text = "Each creature within 20 feet of the test giant must make a 14 Dexterity saving throw, taking 10 (3d6) force damage on a failure. On a success, a creature takes half the damage. A creature standing in the crater must also succeed on a DC 14 Dexterity saving throw or be knocked prone.";
      expect(DDBDescriptions.featureBasics({ text }).save.half).toBe(true);
    });

    it("reads no half damage from an Evasion-style 'would normally take half damage'", () => {
      const text = "The test duelist must make a DC 15 Dexterity saving throw or take 10 (3d6) fire damage. A creature that would normally take half damage on a successful save takes none instead.";
      expect(DDBDescriptions.featureBasics({ text }).save.half).toBe(false);
    });

    it("leaves a later save's half damage to that save", () => {
      const result = DDBDescriptions.featureBasics({ text: "Each creature within 10 feet of the test drake must succeed on a DC 13 Dexterity saving throw or take 7 (2d6) fire damage. The drake then flies up. At the end of its next turn, it lands, and each creature beneath it must make a DC 13 Strength saving throw. On a failed save, a creature takes 9 (2d8) bludgeoning damage. On a successful save, a creature takes half as much damage." });
      expect(result.save.ability).toEqual(["dex"]);
      expect(result.properties.halfDamage).toBe(false);
    });

    it("reads no half damage when a success avoids the damage", () => {
      const result = DDBDescriptions.featureBasics({ text: "Each creature must succeed on a DC 12 Dexterity saving throw or take 7 (2d6) fire damage. On a successful save, the creature takes no damage." });
      expect(result.properties.halfDamage).toBe(false);
    });

    it("leaves a two-ability escape check out of the save", () => {
      const result = DDBDescriptions.featureBasics({ text: "A grappled creature can use its action to make a DC 13 Strength or Dexterity check (its choice), freeing itself on a success." });
      expect(result.properties.isSave).toBe(false);
    });

    it("reads a 2024 save that offers two abilities", () => {
      const result = DDBDescriptions.featureBasics({ text: "Strength or Dexterity Saving Throw (target's choice): DC 14, "
        + "one creature within 5 feet. Failure: The creature has the Restrained condition (escape DC 15 Strength Check)." });
      expect(result.properties.isSave).toBe(true);
      expect(result.save.ability).toEqual(["str", "dex"]);
      expect(result.save.dc.formula).toBe("14");
    });
  });

  it("detects spell save DC", () => {
    const result = DDBDescriptions.featureBasics({ text: "The target must make a Dexterity saving throw against your spell save DC." });
    expect(result.properties.isSpellSave).toBe(true);
    expect(result.properties.isSave).toBe(true);
    expect(result.save.dc.calculation).toBe("spellcasting");
    expect(result.save.ability).toEqual(["dex"]);
  });

  it("detects summon save DC", () => {
    const result = DDBDescriptions.featureBasics({ text: "Strength Saving Throw: DC equals your spell save DC" });
    expect(result.properties.isSummonSave).toBe(true);
    expect(result.properties.isSave).toBe(true);
    expect(result.save.ability).toEqual(["str"]);
  });

  it("detects half damage on save", () => {
    const result = DDBDescriptions.featureBasics({ text: "DC 14 Dexterity saving throw, taking 8d6 fire damage on a failed save, or half as much damage on a successful one." });
    expect(result.properties.halfDamage).toBe(true);
    expect(result.save.half).toBe(true);
  });

  it("detects 'Success: Half damage' format", () => {
    const result = DDBDescriptions.featureBasics({ text: "Dexterity saving throw: DC 15. Success: Half damage." });
    expect(result.properties.halfDamage).toBe(true);
  });

  it("detects healing action", () => {
    const result = DDBDescriptions.featureBasics({ text: "The target regains 10 (2d6 + 3) hit points." });
    expect(result.properties.healingAction).toBe(true);
  });

  it("detects healing with 'regain'", () => {
    const result = DDBDescriptions.featureBasics({ text: "You regain 5 hit points at the start of each turn." });
    expect(result.properties.healingAction).toBe(true);
  });

  it("returns correct midiProperties for attack", () => {
    const result = DDBDescriptions.featureBasics({ text: "Melee Weapon Attack: +5 to hit" });
    expect(result.midiProperties).toHaveProperty("otherSaveDamage", "halfdam");
  });

  it("returns correct midiProperties for non-attack", () => {
    const result = DDBDescriptions.featureBasics({ text: "The target must make a DC 12 Constitution saving throw." });
    expect(result.midiProperties).toHaveProperty("saveDamage", "halfdam");
  });

  it("returns no attack/save for plain description", () => {
    const result = DDBDescriptions.featureBasics({ text: "This creature has advantage on saving throws against being frightened." });
    expect(result.properties.isAttack).toBe(false);
    expect(result.properties.isSave).toBe(false);
    expect(result.properties.healingAction).toBe(false);
  });
});

// =============================================================================
// splitStringByComma
// =============================================================================
describe("DDBDescriptions.splitStringByComma", () => {
  it("splits simple comma-separated values", () => {
    expect(DDBDescriptions.splitStringByComma("fire, cold, lightning")).toEqual(["fire", "cold", "lightning"]);
  });

  it("does not split commas inside parentheses", () => {
    const result = DDBDescriptions.splitStringByComma("charm person (level 5 version), hold person");
    expect(result).toEqual(["charm person (level 5 version)", "hold person"]);
  });

  it("strips asterisks and trailing periods", () => {
    expect(DDBDescriptions.splitStringByComma("*fireball*, *ice storm*.")).toEqual(["fireball", "ice storm"]);
  });

  it("trims whitespace", () => {
    expect(DDBDescriptions.splitStringByComma("  fire ,  cold ")).toEqual(["fire", "cold"]);
  });

  it("handles single item", () => {
    expect(DDBDescriptions.splitStringByComma("fireball")).toEqual(["fireball"]);
  });
});

// =============================================================================
// parseMonsterSpellEntry / parseOutMonsterSpells
// =============================================================================
describe("DDBDescriptions.parseMonsterSpellEntry", () => {
  it("returns a plain name untouched", () => {
    expect(DDBDescriptions.parseMonsterSpellEntry(" fireball ")).toEqual({
      name: "fireball", level: null, extra: null, targetSelf: null, duration: null,
    });
  });

  it("splits a level qualifier out of the name and does not keep it as an extra", () => {
    expect(DDBDescriptions.parseMonsterSpellEntry("charm person (level 5 version)")).toMatchObject({
      name: "charm person", level: "5", extra: null,
    });
  });

  it("treats self only as a self target and keeps it as the extra label", () => {
    expect(DDBDescriptions.parseMonsterSpellEntry("invisibility (self only)")).toMatchObject({
      name: "invisibility", targetSelf: true, extra: "self only",
    });
  });

  it("reads a save DC qualifier as the cast's DC, not part of its label", () => {
    expect(DDBDescriptions.parseMonsterSpellEntry("burning hands (DC 14, level 2 version)")).toMatchObject({
      name: "burning hands", level: "2", extra: null, dc: 14,
    });
    expect(DDBDescriptions.parseMonsterSpellEntry("shatter (DC 13 Constitution)")).toMatchObject({
      name: "shatter", extra: null, dc: 13,
    });
  });

  it("parses a duration qualifier", () => {
    expect(DDBDescriptions.parseMonsterSpellEntry("fly (1-hour duration)")).toMatchObject({
      name: "fly", duration: { override: true, value: "1", units: "hour" }, extra: "1-hour duration",
    });
  });

  it("handles combined qualifiers", () => {
    expect(DDBDescriptions.parseMonsterSpellEntry("invisibility (level 2 version, self only)")).toMatchObject({
      name: "invisibility", level: "2", targetSelf: true, extra: "self only",
    });
  });
});

describe("DDBDescriptions.parseOutMonsterSpells", () => {
  it("parses an innate per-period line", () => {
    const spells = DDBDescriptions.parseOutMonsterSpells("3/day each: charm person (level 5 version), color spray");
    expect(spells).toHaveLength(2);
    expect(spells[0]).toMatchObject({ name: "charm person", level: "5", period: "day", quantity: "3" });
    expect(spells[1]).toMatchObject({ name: "color spray", level: null, period: "day", quantity: "3" });
  });

  it("parses an at will line without period data", () => {
    const spells = DDBDescriptions.parseOutMonsterSpells("At will: dancing lights, minor illusion");
    expect(spells.map((s) => s.name)).toEqual(["dancing lights", "minor illusion"]);
    expect(spells[0].period).toBeUndefined();
  });

  it("returns nothing for non-spell lines", () => {
    expect(DDBDescriptions.parseOutMonsterSpells("The mage is a 9th-level spellcaster.")).toEqual([]);
  });
});

describe("nextTurnExpiry", () => {
  // dnd5e 6.0 anchors a turn edge on the effect's SOURCE or its TARGET; getting
  // that backwards is a significant failure mode

  it("anchors generic referents on the target", () => {
    for (const whos of ["its", "the target's", "the creature's", "that creature's", "their"]) {
      expect(DDBDescriptions.nextTurnExpiry(`is blinded until the end of ${whos} next turn.`))
        .toMatchObject({ expiry: "targetEnd", dae: "turnEnd" });
    }
  });

  it("anchors the caster's own wording on the source", () => {
    expect(DDBDescriptions.nextTurnExpiry("lasts until the start of your next turn."))
      .toMatchObject({ expiry: "sourceStart", dae: "turnStartSource" });
    expect(DDBDescriptions.nextTurnExpiry("until the end of the caster's next turn"))
      .toMatchObject({ expiry: "sourceEnd", dae: "turnEndSource" });
  });

  it("treats a noun naming the acting creature as the source", () => {
    // a summon or class actor acts; the target is referred to generically
    expect(DDBDescriptions.nextTurnExpiry("until the start of the aberration's next turn"))
      .toMatchObject({ expiry: "sourceStart" });
    expect(DDBDescriptions.nextTurnExpiry("until the end of the ranger's next turn"))
      .toMatchObject({ expiry: "sourceEnd" });
  });

  it("reduces adjective-qualified generic referents to their head noun", () => {
    for (const whos of ["the chosen creature's", "the hit creature's", "the frightened creature's"]) {
      expect(DDBDescriptions.nextTurnExpiry(`until the end of ${whos} next turn`))
        .toMatchObject({ expiry: "targetEnd" });
    }
  });

  it("accepts 'beginning' as a synonym for 'start'", () => {
    expect(DDBDescriptions.nextTurnExpiry("until the beginning of its next turn"))
      .toMatchObject({ expiry: "targetStart" });
    expect(DDBDescriptions.nextTurnExpiry("until the beginning of your next turn"))
      .toMatchObject({ expiry: "sourceStart" });
  });

  it("survives a clause split by a newline or non-breaking space", () => {
    expect(DDBDescriptions.nextTurnExpiry("until the end of\nits next turn")).toMatchObject({ expiry: "targetEnd" });
    expect(DDBDescriptions.nextTurnExpiry("until the end of its next turn")).toMatchObject({ expiry: "targetEnd" });
  });

  it("treats an unrecognised possessive as the acting creature", () => {
    // monster names are unbounded ("the demilich's next turn"); rules text names
    // the actor specifically and the affected creature generically
    expect(DDBDescriptions.nextTurnExpiry("Blinded until the end of the demilich's next turn"))
      .toMatchObject({ expiry: "sourceEnd" });
  });

  it("reads a curse that ends at a turn boundary", () => {
    expect(DDBDescriptions.nextTurnExpiry("The target is cursed. At the end of the test hag's next turn, it takes 5 (1d10) necrotic damage, and the curse ends."))
      .toMatchObject({ expiry: "sourceEnd" });
  });

  it("anchors a named monster's own pronoun on the source", () => {
    expect(DDBDescriptions.nextTurnExpiry("must succeed on a DC 14 Wisdom saving throw or be frightened of Brannoc until the end of his next turn."))
      .toMatchObject({ expiry: "sourceEnd" });
    expect(DDBDescriptions.nextTurnExpiry("or be charmed by her until the start of her next turn."))
      .toMatchObject({ expiry: "sourceStart" });
  });

  it("prefers a later target clause over the monster's own pronoun clause", () => {
    expect(DDBDescriptions.nextTurnExpiry("Brannoc looms until the start of his next turn. Each creature that sees him must succeed on a DC 15 Wisdom saving throw or be frightened until the start of the creature's next turn."))
      .toMatchObject({ expiry: "targetStart" });
    expect(DDBDescriptions.nextTurnExpiry("Brannoc looms until the start of his next turn."))
      .toMatchObject({ expiry: "sourceStart" });
  });

  it("keeps the monster's pronoun when its clause is the target's own", () => {
    expect(DDBDescriptions.nextTurnExpiry("Failure: The target is Frightened of Brannoc until the end of his next turn. Success: The target can't take Reactions until the start of its next turn."))
      .toMatchObject({ expiry: "sourceEnd" });
  });

  it("does not read the monster's own cooldown as the effect's end", () => {
    expect(DDBDescriptions.nextTurnExpiry("Failure: The target has the Prone condition. Success or Failure: The giant can't take this action again until the start of its next turn."))
      .toBeNull();
    expect(DDBDescriptions.nextTurnExpiry("The target is blinded until the end of its next turn. She can't use this action again until the start of her next turn."))
      .toMatchObject({ expiry: "targetEnd" });
  });

  it("returns null rather than guessing a non-possessive unknown referent", () => {
    expect(DDBDescriptions.nextTurnExpiry("until the end of some nonsense next turn")).toBeNull();
    expect(DDBDescriptions.nextTurnExpiry("for 1 minute")).toBeNull();
  });

  it("feeds getDuration's native expiry alongside the legacy DAE token", () => {
    const duration = DDBDescriptions.getDuration("blinded until the end of its next turn.", false);
    expect(duration.expiry).toBe("targetEnd");
    expect(duration.dae).toEqual(["turnEnd"]);
  });
});

// =============================================================================
// parseSaves - every save in a body of rules text, not just the first. The
// single-save parsers stop at the first match, which is why a multi-mode item's
// other properties never reach an activity.
// =============================================================================
describe("DDBDescriptions.parseSaves", () => {
  it("reads every explicit-DC save in source order", () => {
    const text = "Each creature must make a DC 15 Dexterity saving throw."
      + " Others must succeed on a DC 19 Charisma save.";

    expect(DDBDescriptions.parseSaves(text).map((save) => [save.ability, save.dc.formula]))
      .toEqual([[["dex"], "15"], [["cha"], "19"]]);
  });

  it("reads the 2024 word order", () => {
    const text = "Constitution Saving Throw: DC 15, each creature in the area.";

    expect(DDBDescriptions.parseSaves(text)).toEqual([
      { ability: ["con"], dc: { calculation: "", formula: "15" }, index: 0, half: false },
    ]);
  });

  it("keeps both halves of an either/or in the ability list", () => {
    expect(DDBDescriptions.parseSaves("must make a DC 16 Strength or Dexterity saving throw")[0].ability)
      .toEqual(["str", "dex"]);
  });

  it("reads the spell save DC phrasing as a calculation", () => {
    expect(DDBDescriptions.parseSaves("must succeed on an Intelligence saving throw against your spell save DC"))
      .toEqual([
        { ability: ["int"], dc: { calculation: "spellcasting", formula: "" }, index: 19, half: false },
      ]);
  });

  it("does not read one sentence twice when patterns overlap", () => {
    const text = "must succeed on a DC 15 Dexterity saving throw against your spell save DC";

    expect(DDBDescriptions.parseSaves(text)).toHaveLength(1);
    expect(DDBDescriptions.parseSaves(text)[0].dc).toEqual({ calculation: "", formula: "15" });
  });

  it("marks a half-on-save damage rider", () => {
    const text = "make a DC 15 Dexterity saving throw, taking 8d6 cold damage on a failed save,"
      + " or half as much damage on a successful one.";

    expect(DDBDescriptions.parseSaves(text)[0].half).toBe(true);
  });

  it("never emits an ability outside the six", () => {
    expect(DDBDescriptions.parseSaves("must succeed on a death saving throw")).toEqual([]);
    expect(DDBDescriptions.parseSaves("must make a DC 13 saving throw of your choice")).toEqual([]);
  });

  it("returns nothing for text naming no save", () => {
    expect(DDBDescriptions.parseSaves("A perfectly ordinary hat.")).toEqual([]);
    expect(DDBDescriptions.parseSaves("")).toEqual([]);
  });
});

// =============================================================================
// stripTables / saveKey
// =============================================================================
describe("DDBDescriptions.stripTables", () => {
  it("removes a random table, whose saves are rows rather than item properties", () => {
    const description = "<p>Roll on the table.</p>"
      + "<table><tr><td>1</td><td>DC 15 Constitution saving throw</td></tr>"
      + "<tr><td>2</td><td>DC 20 Dexterity saving throw</td></tr></table>";

    expect(DDBDescriptions.parseSaves(DDBDescriptions.stripTables(description))).toEqual([]);
  });

  it("leaves prose outside the table alone", () => {
    const description = "<p>A DC 11 Constitution saving throw.</p><table><tr><td>DC 15 Dexterity save</td></tr></table>";

    expect(DDBDescriptions.parseSaves(DDBDescriptions.stripTables(description)).map((save) => save.dc.formula))
      .toEqual(["11"]);
  });
});

describe("DDBDescriptions.saveKey", () => {
  it("treats the same roll against the same DC as one property", () => {
    const [first, second] = DDBDescriptions.parseSaves(
      "make a DC 15 Constitution saving throw. It repeats the DC 15 Constitution save each turn.",
    );
    expect(DDBDescriptions.saveKey(first)).toBe(DDBDescriptions.saveKey(second));
  });

  it("separates the same ability at a different DC", () => {
    const [first, second] = DDBDescriptions.parseSaves(
      "a DC 13 Wisdom saving throw. Later, a DC 18 Wisdom saving throw.",
    );
    expect(DDBDescriptions.saveKey(first)).not.toBe(DDBDescriptions.saveKey(second));
  });

  it("ignores the order the abilities were written in", () => {
    expect(DDBDescriptions.saveKey({ ability: ["dex", "str"], dc: { calculation: "", formula: "15" } }))
      .toBe(DDBDescriptions.saveKey({ ability: ["str", "dex"], dc: { calculation: "", formula: "15" } }));
  });
});

// =============================================================================
// parseChecks - every explicit-DC ability check in a body of rules text, classified by
// whether it releases something the item did. See docs/build/multi-roll-items.md.
// =============================================================================
describe("DDBDescriptions.parseChecks", () => {
  it("reads the DC, ability and skill of a skill check", () => {
    const [check] = DDBDescriptions.parseChecks(
      "To escape, the target must take an action to make a DC 15 Strength (Athletics) check, freeing the Restrained creature on a success.",
    );
    expect(check.dc).toEqual({ calculation: "", formula: "15" });
    expect(check.abilities).toEqual(["str"]);
    expect(check.associated).toEqual(["ath"]);
  });

  it("leaves associated empty for a bare ability check", () => {
    const [check] = DDBDescriptions.parseChecks("A creature can use its action to make a DC 13 Strength check, freeing itself on a success.");
    expect(check.abilities).toEqual(["str"]);
    expect(check.associated).toEqual([]);
  });

  it("reads both halves of an either/or check with skills", () => {
    const [check] = DDBDescriptions.parseChecks(
      "A target Restrained by the rope can take an action to make its choice of a DC 15 Strength (Athletics) or Dexterity (Acrobatics) check.",
    );
    expect(check.abilities).toEqual(["str", "dex"]);
    expect(check.associated).toEqual(["ath", "acr"]);
  });

  it("reads an either/or check without skills and drops the choice qualifier", () => {
    const [check] = DDBDescriptions.parseChecks(
      "A grappled creature can use its action to make a DC 13 Strength or Dexterity check (its choice), freeing itself on a success.",
    );
    expect(check.abilities).toEqual(["str", "dex"]);
    expect(check.associated).toEqual([]);
  });

  it("reads two skills named in one parenthesis", () => {
    const [check] = DDBDescriptions.parseChecks("If a character succeeds on a DC 20 Intelligence (Arcana or History) check, the character recalls lore.");
    expect(check.associated).toEqual(["arc", "his"]);
  });

  it("maps tool names, in parentheses or after 'using', with either apostrophe", () => {
    expect(DDBDescriptions.parseChecks("spends 1 hour to make a DC 16 Dexterity (smith’s or tinker’s tools) check.")[0].associated)
      .toEqual(["smith", "tinker"]);
    expect(DDBDescriptions.parseChecks("succeeding on a DC 30 Dexterity check using thieves' tools.")[0].associated)
      .toEqual(["thief"]);
  });

  describe("release checks", () => {
    const releases: [string, string][] = [
      ["freeing", "A creature can use its action to make a DC 13 Strength check, freeing itself or another creature within its reach on a success."],
      ["to escape", "To escape, the target or a creature within 5 feet of it must take an action to make a DC 10 Strength (Athletics) check, freeing the Restrained creature on a success."],
      ["bursting", "Bursting free of the Barrel requires a successful DC 20 Strength (Athletics) check as an action."],
      ["breaking them", "Breaking them requires a successful DC 20 Strength check."],
      ["ending the restrained condition", "The creature can use its action to make a DC 16 Strength check, ending the restrained condition on a success."],
      ["ending the effect of wounds", "The wounded creature can use an action to make a DC 15 Wisdom (Medicine) check, ending the effect of such wounds on it on a success."],
      ["pulling off", "A creature can use its action to make a DC 14 Strength check, pulling the scarf off itself or another creature within its reach on a success."],
      ["break the restraint", "As an action, a creature Restrained by an arrow can make a DC 20 Strength (Athletics) check to try to break the restraint."],
      ["to free it", "The target or a creature within reach of it can take an action to make a DC 15 Strength (Athletics) check to free it."],
      ["dislodging", "A creature can use its action to make a DC 15 Strength check, dislodging the spear on a success."],
      ["extinguish", "A creature can end this damage by using its action to make a DC 10 Dexterity check to extinguish the flames."],
      ["doing so with a successful", "As an action, a restrained creature can attempt to free itself from the ice, doing so with a successful DC 20 Strength (Athletics) check."],
    ];
    for (const [label, text] of releases) {
      it(`recognises "${label}"`, () => {
        expect(DDBDescriptions.parseChecks(text)[0].release).toBe(true);
      });
    }

    it("reads the outcome from the sentence that follows a bare check", () => {
      const [check] = DDBDescriptions.parseChecks(
        "The restrained target can use its action to make a DC 15 Strength check. On a success, it is no longer restrained. The scarf is silk.",
      );
      expect(check.release).toBe(true);
      expect(check.sentence).toBe("The restrained target can use its action to make a DC 15 Strength check. On a success, it is no longer restrained.");
    });

    it("does not read a following section label as the outcome", () => {
      const [check] = DDBDescriptions.parseChecks(
        "<p>A creature must make a DC 15 Strength check.</p><p><strong>Flight of the Couatls.</strong> The bow frees the target on a success.</p>",
      );
      expect(check.sentence).toBe("A creature must make a DC 15 Strength check.");
      expect(check.release).toBe(false);
    });
  });

  describe("checks that are not a release", () => {
    const scenery: [string, string][] = [
      ["an attack-or-check alternative", "either by making a successful attack roll against AC 24 or a successful DC 24 Dexterity (Acrobatics) check, freeing the stone."],
      ["holding a lid shut", "a creature outside the vase can make a DC 25 Strength check, preventing you from leaving on a success."],
      ["lock-picking", "A creature proficient with thieves' tools can pick this lock with a successful DC 15 Dexterity check."],
      ["a repair at a rest", "The penalty can be removed by casting the Mending spell on the object or by succeeding on a DC 10 Dexterity check using Smith’s Tools as part of a Short Rest or Long Rest."],
      ["noticing", "A creature notices the caltrops with a successful DC 20 Wisdom (Perception) check."],
      ["prying a book open", "A DC 25 Strength check is required to close it, pry it open, or tear out a page against its will."],
      ["identifying an illusion", "Someone who uses an action to visually inspect the creature identifies it as illusory with a successful DC 15 Intelligence (Investigation) check."],
      ["breaking a fall", "A creature falling past the test ledge can make a DC 12 Dexterity check to break a fall onto it."],
      ["a failure ending a spell", "The target must succeed on a DC 13 Wisdom check or lose Concentration, ending its spell effects."],
      ["a check after an initialism", "Anyone who reads the D.C. Strength register can make a DC 12 Strength check to lift it."],
    ];
    for (const [label, text] of scenery) {
      it(`stays silent on ${label}`, () => {
        const [check] = DDBDescriptions.parseChecks(text);
        expect(check).toBeDefined();
        expect(check.release).toBe(false);
      });
    }
  });

  describe("activation", () => {
    it("reads an action, a bonus action and a reaction", () => {
      expect(DDBDescriptions.parseChecks("As an action, make a DC 10 Strength check to escape.")[0].activation).toBe("action");
      expect(DDBDescriptions.parseChecks("As a bonus action, make a DC 10 Strength check to escape.")[0].activation).toBe("bonus");
      expect(DDBDescriptions.parseChecks("can use its reaction to make a DC 10 Strength check to escape.")[0].activation).toBe("reaction");
      expect(DDBDescriptions.parseChecks("take the Utilize action to make a DC 30 Strength (Athletics) check to escape.")[0].activation).toBe("action");
    });

    it("defaults an escape to an action and anything else to special", () => {
      expect(DDBDescriptions.parseChecks("Bursting free requires a successful DC 20 Strength check.")[0].activation).toBe("action");
      expect(DDBDescriptions.parseChecks("A controlled creature can make a DC 17 Charisma check each day at dawn. On a success, it is no longer affected.")[0].activation).toBe("special");
    });
  });

  it("ignores checks that are rows of a table once the caller strips it", () => {
    const text = "<p>Roll on the table.</p><table><tr><td>It takes a successful DC 20 Strength check to free yourself.</td></tr></table>";
    expect(DDBDescriptions.parseChecks(DDBDescriptions.stripTables(text))).toEqual([]);
  });

  it("returns checks in source order", () => {
    const text = "Escaping requires a successful DC 20 Dexterity (Sleight of Hand) check as an action. Bursting them requires a successful DC 25 Strength (Athletics) check as an action.";
    expect(DDBDescriptions.parseChecks(text).map((check) => check.dc.formula)).toEqual(["20", "25"]);
  });

  it("returns nothing for text without a check", () => {
    expect(DDBDescriptions.parseChecks("must succeed on a DC 15 Strength saving throw")).toEqual([]);
    expect(DDBDescriptions.parseChecks("")).toEqual([]);
  });
});

describe("DDBDescriptions.checkKey", () => {
  it("treats the same roll at the same DC as one property", () => {
    const [first, second] = DDBDescriptions.parseChecks(
      "make a DC 15 Strength (Athletics) check to escape. Later it can repeat the DC 15 Strength (Athletics) check to escape.",
    );
    expect(DDBDescriptions.checkKey(first)).toBe(DDBDescriptions.checkKey(second));
  });

  it("separates the same DC asked of a different skill", () => {
    const [first, second] = DDBDescriptions.parseChecks(
      "make a DC 20 Dexterity (Sleight of Hand) check to escape. Or make a DC 20 Strength (Athletics) check to escape.",
    );
    expect(DDBDescriptions.checkKey(first)).not.toBe(DDBDescriptions.checkKey(second));
  });
});

// =============================================================================
// monsterIgnoredComponents
// =============================================================================
describe("DDBDescriptions.monsterIgnoredComponents", () => {
  const all = ["vocal", "somatic", "material"];

  it.each([
    ["requiring no Material components and using Charisma", ["material"]],
    ["requiring no material components:", ["material"]],
    ["requiring no material spell components and using Wisdom", ["material"]],
    ["It requires no material components to cast its spells.", ["material"]],
    ["requiring no Somatic or Material components and using Wisdom", ["somatic", "material"]],
    ["requiring no verbal or material components:", ["vocal", "material"]],
    ["It requires no verbal components to cast its spells.", ["vocal"]],
    ["requiring no spell components and using Intelligence", all],
    ["requiring no spellcasting components and using Intelligence", all],
    ["requiring no components:", all],
    ["requiring no components other than its gear, which doesn't function for others:", all],
    ["requiring no material components or concentration", ["material"]],
  ])("reads %s", (text, expected) => {
    expect(DDBDescriptions.monsterIgnoredComponents(text)).toEqual(expected);
  });

  it("waives nothing when components are not mentioned as waived", () => {
    expect(DDBDescriptions.monsterIgnoredComponents("using Charisma as the spellcasting ability")).toEqual([]);
    expect(DDBDescriptions.monsterIgnoredComponents("no concentration required")).toEqual([]);
  });
});

describe("DDBDescriptions.extraConditionClauses", () => {
  it.each([
    ["a 'fails by 5 or more' condition", "Constitution Saving Throw: DC 12. Failure: The target has the Poisoned condition for 1 hour. If the saving throw fails by 5 or more, the target also has the Unconscious condition while Poisoned in this way.", "unconscious", "fails by 5 or more"],
    ["a 2014 'fails by 5 or more' with riders", "The target must make a DC 12 Constitution saving throw. If the target fails the saving throw by 5 or more, it is also poisoned for 1 minute, and it is paralyzed while poisoned in this way.", "poisoned", "fails by 5 or more"],
    ["a condition 'instead of' the first", "On a failed save, the target has the restrained condition. On a failed save, the target has the petrified condition instead of the restrained condition.", "petrified", "second failure"],
    ["a later save 'or become' a condition", "The target begins to turn to stone and is restrained. It must succeed on a DC 20 Constitution saving throw at the end of its next turn or become petrified.", "petrified", "second failure"],
    ["a 'Second Failure' stage that takes damage first", "Wisdom Saving Throw: DC 11. First Failure: The target has the Charmed condition. Second Failure: The target takes 3 (1d6) Psychic damage and has the Stunned condition.", "stunned", "second failure"],
  ])("reads %s", (_label, text, condition, qualifier) => {
    const [clause] = DDBDescriptions.extraConditionClauses(text);
    expect(clause?.status.condition).toBe(condition);
    expect(clause?.qualifier).toBe(qualifier);
  });

  it("gives each later stage its own clause, skipping a stage with no condition", () => {
    const clauses = DDBDescriptions.extraConditionClauses("Dexterity Saving Throw: DC 11. Failure: The target's Speed is halved. Second Failure: The target is stuck fast. Third Failure: The target has the Restrained condition.");
    expect(clauses.map((clause) => [clause.status.condition, clause.qualifier])).toEqual([["restrained", "third failure"]]);
  });

  it("reads a later stage's cap from the sentences after its own", () => {
    const [clause] = DDBDescriptions.extraConditionClauses("Wisdom Saving Throw: DC 12, each creature in a 10-foot Cone. First Failure: The target has the Incapacitated condition until the end of its next turn, when it repeats the save. Second Failure: The target has the Stunned condition, and it repeats the save at the end of each of its turns, ending the effect on itself on a success. After 1 minute, it succeeds automatically.");
    expect(clause?.status.condition).toBe("stunned");
    expect(clause?.status.duration).toEqual({ value: 1, units: "minutes" });
  });

  it("marks a 'fails by' condition that lasts as long as the first", () => {
    const [clause] = DDBDescriptions.extraConditionClauses("Wisdom Saving Throw: DC 11. Failure: The target has the Charmed condition until the end of its next turn. If the save fails by 5 or more, the target also has the Stunned condition for the same duration.");
    expect(clause).toMatchObject({ qualifier: "fails by 5 or more", sameDuration: true });
  });

  it("carries the riders of a 'fails by' clause", () => {
    const [clause] = DDBDescriptions.extraConditionClauses("If the target fails the saving throw by 5 or more, it is also poisoned for 1 minute, and it is paralyzed while poisoned in this way.");
    expect(clause.status.riderStatuses).toEqual(["paralyzed"]);
  });

  it("reads nothing from a plain save", () => {
    expect(DDBDescriptions.extraConditionClauses("The target must succeed on a DC 15 Wisdom saving throw or be frightened for 1 minute.")).toEqual([]);
  });
});

describe("DDBDescriptions.dcParser condition search past a non-condition", () => {
  it.each([
    ["'knocked prone' after the damage", "Each creature must make a DC 18 Dexterity saving throw. On a failed save, the creature takes 71 (11d12) force damage and is knocked prone.", "prone"],
    ["'pushed ... and knocked prone'", "Each creature must make a DC 15 Strength saving throw. On a failure, a creature takes 27 (6d8) bludgeoning damage and is pushed up to 15 feet away and knocked prone.", "prone"],
    ["a joined pair after the damage", "The target must make a DC 13 Constitution saving throw. On a failed save, the target takes 13 (3d8) poison damage and has the blinded and deafened conditions for 1 minute.", "blinded"],
    ["'or it takes ... and is'", "The target must succeed on a DC 23 Wisdom saving throw, or it takes 16 (3d10) psychic damage and is frightened until the end of its next turn.", "frightened"],
    ["'fail this saving throw are ... knocked prone'", "Each creature must make a DC 14 Strength saving throw. Creatures who fail this saving throw are pushed 10 feet and knocked prone.", "prone"],
    ["'or be pushed ... and knocked prone'", "If the target is Medium or smaller, it must succeed on a DC 14 Strength saving throw or be pushed 5 feet away and knocked prone.", "prone"],
    ["'fails its save ... is knocked prone'", "One creature must make a DC 13 Dexterity saving throw. A creature that fails its save takes 4 (1d8) acid damage and is knocked prone.", "prone"],
  ])("finds the condition in %s", (_label, text, condition) => {
    const result = DDBDescriptions.parseStatusCondition({ text, fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe(condition);
  });

  it("keeps the save from the first match when a later one names the condition", () => {
    const result = DDBDescriptions.dcParser({ text: "Each creature must succeed on a DC 15 Strength saving throw or be pulled up to 20 feet. A second creature must succeed on a DC 12 Wisdom saving throw or be blinded until the end of its next turn.", fallbacks: true });
    expect(result.save.dc.formula).toBe("15");
    expect(result.save.ability).toEqual(["str"]);
    expect(result.match?.groups?.condition).toBe("blinded");
  });

  it("keeps the first match without fallbacks, as choice options built from a parent's text need", () => {
    const text = "Sea. On a failed save, the creature is knocked prone, as if struck by a wave. Tundra. That creature must succeed on a Strength saving throw, or its speed is reduced to 0.";
    expect(DDBDescriptions.parseStatusCondition({ text }).success).toBe(false);
  });
});

describe("DDBDescriptions.parseChecks release wording", () => {
  it.each(["grafted", "enveloped", "attached", "buried", "engulfed", "trapped"])("reads 'is no longer %s' as an escape", (state) => {
    const [check] = DDBDescriptions.parseChecks(`A creature within 5 feet can take an action to make a DC 15 Strength (Athletics) check. On a successful check, the target is no longer ${state}.`);
    expect(check.release).toBe(true);
    expect(check.escape).toBe(true);
    expect(check.dc.formula).toBe("15");
  });
});

describe("DDBDescriptions.parseChecks remove and extricate wording", () => {
  it.each([
    ["remove the claw", "Any creature can take an action to remove the claw with a successful DC 14 Wisdom (Medicine) check.", false],
    ["remove one object", "A creature can take its action to remove one metal object from the pillar by succeeding on a DC 15 Strength check.", false],
    ["extricate itself", "A creature can use an action to try to extricate itself from the sticky puddle with a successful DC 11 Strength check.", true],
    ["no longer has the condition", "A creature can make a DC 17 Strength (Athletics) check. On a successful check, the buried creature no longer has the prone or restrained condition.", true],
  ])("reads '%s' as a release", (_label, text, escape) => {
    const [check] = DDBDescriptions.parseChecks(text);
    expect(check.release).toBe(true);
    expect(check.escape).toBe(escape);
  });
});

describe("DDBDescriptions.dcParser prerequisite clauses", () => {
  // "if it has the X condition" names a condition the feature checks for, not one it imposes
  it.each([
    ["a trait's incapacitated prerequisite", "If the assassin is subjected to an effect that allows it to make a Dexterity saving throw to take only half damage, the assassin instead takes no damage if it succeeds on the save and only half damage if it fails. It can't use this trait if it has the Incapacitated condition."],
    ["an aura's incapacitated prerequisite", "Undead creatures of the death knight's choice (excluding itself) in a 60-foot Emanation originating from it have Advantage on attack rolls and saving throws. It can't use this trait if it has the Incapacitated condition."],
    ["an 'even if it has the' clause after a save", "Wisdom Saving Throw: DC 13, one creature the inquisitive can see within 60 feet. Failure: 10 (3d6) Psychic damage, and the target is marked. The inquisitive has Advantage on attack rolls against a target it has marked. While marked, the target can't become hidden from the inquisitive, and if it has the Invisible condition, it gains no benefit from that condition against the inquisitive."],
    ["an 'unless it has the' clause in the save sentence", "Each creature in the area must succeed on a DC 15 Wisdom saving throw unless it has the Incapacitated condition."],
    ["an 'unless the target has the' clause", "The target must succeed on a DC 14 Constitution saving throw, and unless the target has the Poisoned condition, it takes 7 (2d6) poison damage."],
    ["a 2024 target clause naming a grappled creature", "Constitution Saving Throw: DC 14, one creature that is Grappled by the lurker. Failure: 33 (6d10) Piercing damage. Success: Half damage."],
    ["a 2024 target clause naming a prone creature", "Dexterity Saving Throw: DC 13, one creature within 5 feet that has the Prone condition. Failure: 16 (3d10) Bludgeoning damage. Success: Half damage."],
  ])("imposes nothing from %s", (_label, text) => {
    for (const fallbacks of [false, true]) {
      const result = DDBDescriptions.parseStatusCondition({ text, fallbacks });
      expect(result.success).toBe(false);
    }
  });

  it.each([
    ["a push and a fall", "Hit: 12 (2d8 + 3) Bludgeoning damage, and the target is pushed up to 10 feet away from the test ram and knocked prone."],
    ["a fall alone", "Hit: 9 (2d6 + 2) Bludgeoning damage, and if the target is a creature, it is knocked prone."],
  ])("reads a hit's Prone after %s", (_label, text) => {
    const result = DDBDescriptions.parseStatusCondition({ text, fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("prone");
  });

  it("reads a save's Prone from 'falling prone on a failed save'", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Each creature in the line must make a DC 13 Dexterity saving throw, taking 9 (2d8) bludgeoning damage and falling prone on a failed save, or half as much damage on a successful one.", fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("prone");
  });

  it("reads no Prone a later trigger imposes", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Hit: 5 (1d6 + 2) Bludgeoning damage, and whenever the target moves before its next turn, it is knocked prone.", fallbacks: true });
    expect(result.condition).not.toBe("prone");
  });

  it("keeps a hit's Prone beside an independent later trigger", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Hit: 5 (1d6 + 2) Bludgeoning damage, and the target is knocked prone, and whenever it stands up, it takes 3 Cold damage.", fallbacks: true });
    expect(result.condition).toBe("prone");
  });

  it("still reads the condition a size prerequisite leads into", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Hit: 10 (1d10 + 5) Bludgeoning damage. If the target is a Large or smaller creature, it has the Grappled condition (escape DC 15).", fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("grappled");
  });

  it("reads a condition beside a reprieve, not the 'while it has the' rider clause after it", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Hit: 5 (1d4 + 3) Piercing damage plus 7 (3d4) Necrotic damage. If the target is reduced to 0 Hit Points by this attack, the target becomes Stable but has the Poisoned condition for 1 hour. While it has the Poisoned condition, the target has the Paralyzed condition.", fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("poisoned");
  });

  it("reads a 2024 failure's condition past a target clause that names another", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Strength Saving Throw: DC 15, one creature that is Grappled by the lurker. Failure: 9 (2d8) Bludgeoning damage, and the target has the Prone condition.", fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("prone");
  });

  it("still reads a 'while X' rider's condition", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Failure: 13 (2d6 + 6) Bludgeoning damage, and the target has the Grappled condition (escape DC 14). While Grappled, the target has the Restrained condition.", fallbacks: true });
    expect(result.success).toBe(true);
    expect(result.condition).toBe("grappled");
  });
});

describe("DDBDescriptions.parseStatusCondition cursed, exhaustion and condition pairs", () => {
  const parse = (text: string) => DDBDescriptions.parseStatusCondition({ text, fallbacks: true });

  it.each([
    ["plain", "Constitution Saving Throw: DC 12. Failure: The target is cursed. Success: The target is immune to this curse for 24 hours."],
    ["DDB markup", "Constitution Saving Throw: DC 12. Failure: The target is Curses;cursed. Success: The target is immune to this curse for 24 hours."],
  ])("reads a %s curse as the Cursed status", (_label, text) => {
    const result = parse(text);
    expect(result.success).toBe(true);
    expect(result.condition).toBe("cursed");
    expect(result.conditionName).toBe("Cursed");
  });

  it("carries the conditions a curse brings as riders", () => {
    const result = parse("Wisdom Saving Throw: DC 11, one creature within 5 feet. Failure: 7 (2d6) Psychic damage, and the target is cursed for 1 hour. Until the curse ends, the target has the Charmed and Poisoned conditions.");
    expect(result.condition).toBe("cursed");
    expect(result.riderStatuses).toEqual(["charmed", "poisoned"]);
  });

  it("carries a 'While cursed' pair as riders", () => {
    const result = parse("Charisma Saving Throw: DC 12, each creature nearby. Failure: The target is Curses;cursed. While cursed, the target has the Blinded and Deafened conditions.");
    expect(result.condition).toBe("cursed");
    expect(result.riderStatuses).toEqual(["blinded", "deafened"]);
  });

  it.each([
    ["a 2014 save sentence", "Each creature nearby must succeed on a DC 15 Constitution saving throw or gain 1 level of exhaustion."],
    ["a word number after damage", "Each creature nearby must succeed on a DC 15 Constitution saving throw or take 9 (2d8) force damage and gain one level of exhaustion."],
    ["a 2024 failure", "Wisdom Saving Throw: DC 14, one creature within 60 feet. Failure: 10 (3d6) Psychic damage, and the target gains 1 Exhaustion level."],
    ["a failed save that suffers it", "Each creature in the cube must make a DC 13 Constitution saving throw. On a failed save, a creature takes 9 (2d8) psychic damage and suffers 1 level of exhaustion."],
  ])("reads an Exhaustion level from %s", (_label, text) => {
    const result = parse(text);
    expect(result.success).toBe(true);
    expect(result.condition).toBe("exhaustion");
  });

  it.each([
    ["one row of a roll table", "Constitution Saving Throw: DC 11. Failure: Roll 1d6: on a 1-3, the target takes 3 (1d6) Poison damage; on a 4-6, the target gains 1 Exhaustion level."],
    ["a later conditional sentence", "Wisdom Saving Throw: DC 14, one creature within 60 feet. Failure: 10 (3d6) Psychic damage. If the target has the Charmed condition, it gains 1 Exhaustion level."],
  ])("reads no Exhaustion level from %s", (_label, text) => {
    expect(parse(text).condition).not.toBe("exhaustion");
  });

  it.each([
    ["a failure pair with a duration", "Strength Saving Throw: DC 15, one creature. Failure: 9 (2d8) Thunder damage, the target is pushed up to 15 feet away, and has the Deafened and Stunned conditions until the end of its next turn.", "deafened", ["stunned"]],
    ["a hit pair", "Ranged Attack Roll: +5, range 30 ft. Hit: 7 (1d6 + 4) Poison damage, and the target has the Blinded and Poisoned conditions until the start of the monster's next turn.", "blinded", ["poisoned"]],
    ["a state the failure puts the target in", "Strength Saving Throw: DC 13, one creature the plant is grappling. Failure: The target is trapped in the pod. While trapped, the target has the Blinded and Paralyzed conditions.", "blinded", ["paralyzed"]],
    ["a grapple that brings a pair", "Strength Saving Throw: DC 15, one creature within 5 feet. Failure: The target has the Grappled condition (escape DC 14). Until the grapple ends, the target has the Blinded and Restrained conditions.", "grappled", ["blinded", "restrained"]],
  ])("reads both conditions of %s", (_label, text, condition, riders) => {
    const result = parse(text);
    expect(result.success).toBe(true);
    expect(result.condition).toBe(condition);
    expect(result.riderStatuses).toEqual(riders);
  });
});

describe("DDBDescriptions.parseStatusCondition 2014 curse and grapple riders", () => {
  it("carries a 'While cursed, the target is X and Y' pair", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "The target must succeed on a DC 14 Wisdom saving throw or be cursed. While cursed, the target is blinded and deafened.", fallbacks: true });
    expect(result.condition).toBe("cursed");
    expect(result.riderStatuses).toEqual(["blinded", "deafened"]);
  });

  it("reads the grapple of 'that creature has the grappled condition (escape DC N)' with its restrained rider", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Hit: 9 (1d8 + 5) bludgeoning damage. If it hits a Medium or smaller creature, that creature has the grappled condition (escape DC 15). Until this grapple ends, the target has the restrained condition.", fallbacks: true });
    expect(result.condition).toBe("grappled");
    expect(result.riderStatuses).toEqual(["restrained"]);
  });
});

describe("DDBDescriptions.speedReduction", () => {
  it.each([
    ["a flat penalty on a hit", "Hit: 9 (2d4 + 4) Piercing damage, and the target's Speed decreases by 10 feet until the end of its next turn.", "bonus", "-10"],
    ["a 2014 penalty after a save", "The target must succeed on a DC 14 Constitution saving throw, or for 1 minute, its speed is reduced by 10 feet.", "bonus", "-10"],
    ["a halved speed", "Failure: 10 (3d6) Piercing damage, and the target's Speed is halved until the end of its next turn.", "multiplier", "0.5"],
    ["a speed of 0", "On a failed save, the creature takes 18 (4d8) cold damage, and its speed is reduced to 0 until the end of its next turn.", "multiplier", "0"],
    ["a speed that becomes 0", "On a failed save, the creature takes 18 (4d8) force damage, and its speed becomes 0 until the start of the monster's next turn.", "multiplier", "0"],
    ["a 2014 \"or have its speed reduced to 0\"", "The target must succeed on a DC 12 Strength saving throw or have its speed reduced to 0.", "multiplier", "0"],
    ["a 2014 \"or have its speed reduced by\"", "The target must succeed on a DC 12 Strength saving throw or have its speed reduced by 15 feet.", "bonus", "-15"],
  ])("reads %s", (_label, text, mode, value) => {
    const result = DDBDescriptions.speedReduction(text);
    expect(result?.mode).toBe(mode);
    expect(result?.value).toBe(value);
    expect(result?.ridesOn).toBeNull();
  });

  it("skips the loser of a contest", () => {
    expect(DDBDescriptions.speedReduction("Whoever loses the contested check has its speed reduced to 0.")).toBeNull();
  });

  it("reads the duration", () => {
    const result = DDBDescriptions.speedReduction("The target must succeed on a DC 14 Constitution saving throw, or for 1 minute, its speed is reduced by 10 feet.");
    expect(result?.seconds).toBe(60);
  });

  it("reads a repeat save's automatic-success cap from a later sentence", () => {
    const result = DDBDescriptions.speedReduction("Failure: The target's Speed decreases by 15 feet and it smells of brine. It repeats the save at the end of each of its turns, ending the effect on itself on a success. After 10 minutes, it succeeds automatically.");
    expect(result).toMatchObject({ mode: "bonus", value: "-15", seconds: 600 });
    // only the cap is read, not another effect's duration in the sentences between
    expect(DDBDescriptions.speedReduction("Failure: The target's Speed decreases by 15 feet. It also has the Deafened condition for 8 hours. It repeats the save at the end of each of its turns, ending the effect on itself on a success. After 10 minutes, it succeeds automatically.")).toMatchObject({ seconds: 600 });
    // a later save's own cap is not this penalty's
    expect(DDBDescriptions.speedReduction("Failure: The target's Speed decreases by 15 feet. Charisma Saving Throw: DC 11. Failure: The target is Deafened and repeats the save at the end of each of its turns. After 10 minutes, it succeeds automatically.")).toMatchObject({ seconds: null });
  });

  it("reads a penalty sharing its sentence with the repeat save's success", () => {
    const result = DDBDescriptions.speedReduction("Failure: The target has the Charmed condition for 1 hour. While Charmed, the target's Speed is 0, and it repeats the save at the end of each of its turns, ending the effect on a success.");
    expect(result).toMatchObject({ mode: "multiplier", value: "0", ridesOn: "charmed" });
    expect(DDBDescriptions.speedReduction("Success: The target's Speed is halved until the end of its next turn.")).toBeNull();
  });

  it("ties a penalty to the condition its sentence names", () => {
    const result = DDBDescriptions.speedReduction("Failure: The target is cursed for 1 minute. Until the curse ends, the target has the Poisoned condition, and its Speed is reduced by 10 feet.");
    expect(result?.ridesOn).toBe("cursed");
  });

  it.each([
    ["a success clause", "On a successful save, the target's speed is reduced by 10 feet until the start of the monster's next turn."],
    ["a success that keeps the speed", "On a successful save, the creature takes half as much damage, and its speed isn't reduced."],
    ["the monster's own speed", "The golem's speed is reduced to 0 until the end of its next turn."],
    ["an increase", "The target's Speed increases by 10 feet until the end of its next turn."],
  ])("reads nothing from %s", (_label, text) => {
    expect(DDBDescriptions.speedReduction(text)).toBeNull();
  });
});

describe("DDBDescriptions.speedReduction guards", () => {
  it.each([
    ["a prerequisite", "The soldier can't use this trait if its speed is 0."],
    ["the monster slowing itself", "If the golem takes lightning damage, its speed is halved until the end of its next turn."],
    ["a second stage", "Second Failure: The creature's Speed is halved."],
  ])("reads nothing from %s", (_label, text) => {
    expect(DDBDescriptions.speedReduction(text)).toBeNull();
  });

  it("ties 'has its speed halved' after 'While poisoned in this way' to Poisoned", () => {
    const result = DDBDescriptions.speedReduction("Each creature must succeed on a DC 13 Constitution saving throw or be poisoned. While poisoned in this way, a creature has its speed halved by the brew.");
    expect(result?.mode).toBe("multiplier");
    expect(result?.value).toBe("0.5");
    expect(result?.ridesOn).toBe("poisoned");
  });

  it("reads 'or have its speed halved' after a save", () => {
    const result = DDBDescriptions.speedReduction("Each creature must succeed on a DC 16 Constitution saving throw or have its speed halved until the end of its next turn.");
    expect(result?.value).toBe("0.5");
  });

  it("reads nothing from a speed halved without 'has' or 'is'", () => {
    expect(DDBDescriptions.speedReduction("The creature moves at its speed halved.")).toBeNull();
  });

  it("ties 'While the creature is Charmed in this way' to Charmed", () => {
    const result = DDBDescriptions.speedReduction("While the creature is Charmed in this way, its Speed is reduced to 0.");
    expect(result?.ridesOn).toBe("charmed");
  });
});

describe("DDBDescriptions.conditionGivenSentence", () => {
  it.each([
    ["a failed save", "The target must succeed on a DC 13 Constitution saving throw or become poisoned. While poisoned in this way, it can't regain hit points."],
    ["a Failure line", "Failure: It becomes Poisoned for 1 hour."],
    ["an opening If clause", "If the target is a creature, it must succeed on a DC 12 Constitution saving throw or become poisoned."],
    ["a glued outcome", "Each creature must make a DC 15 Constitution saving throw.On a success or failure, the creature has the poisoned condition for 1 hour."],
  ])("finds the condition given by %s", (_label, text) => {
    expect(DDBDescriptions.conditionGivenSentence(text, "poisoned")).not.toBeNull();
  });

  it.each([
    ["a check for it", "If the target is Poisoned, it takes 8 (2d6) Poison damage. While Poisoned, it can't regain Hit Points."],
    ["the monster's own", "The target takes 8 (1d8 + 4) Force damage. The knight becomes Poisoned for 1 minute."],
  ])("finds nothing for %s", (_label, text) => {
    expect(DDBDescriptions.conditionGivenSentence(text, "poisoned")).toBeNull();
  });

  it("starts the glued outcome sentence on its label", () => {
    expect(DDBDescriptions.conditionGivenSentence("Each creature must make a DC 15 Constitution saving throw.On a success or failure, the creature has the poisoned condition for 1 hour.", "poisoned"))
      .toBe("On a success or failure, the creature has the poisoned condition for 1 hour.");
  });
});

describe("DDBDescriptions.noHealing", () => {
  it.each([
    ["a hit", "Hit: 13 (3d8) Necrotic damage, and the target can't regain Hit Points until the start of the wraithling's next turn.", "sourceStart"],
    ["a failed save", "Failure: 10 (3d6) Necrotic damage, and the target can't regain Hit Points until the end of its next turn.", "targetEnd"],
    ["an area", "Creatures within 30 feet of the gravecaller, including ones behind barriers, can't regain hit points until the end of the gravecaller's next turn.", "sourceEnd"],
  ])("reads %s", (_label, text, expiry) => {
    const result = DDBDescriptions.noHealing(text);
    expect(result?.ridesOn).toBeNull();
    expect(result?.expiry).toBe(expiry);
  });

  it("reads an area ending on the monster's pronoun as timed", () => {
    expect(DDBDescriptions.noHealing("Creatures within 30 feet of him can't regain hit points until the end of his next turn.")?.expiry).toBe("sourceEnd");
  });

  it("reads a target's condition named in the sentence before", () => {
    expect(DDBDescriptions.noHealing("Failure: The target takes 7 (2d6) Poison damage and has the Poisoned condition. While Poisoned, it can't regain Hit Points.")?.ridesOn).toBe("poisoned");
  });

  it("reads a penalty whose repeat save ends it on a success", () => {
    expect(DDBDescriptions.noHealing("Failure: The target has the Poisoned condition. While Poisoned, the target can't regain Hit Points, and it repeats the save at the end of each of its turns, ending the effect on itself on a success.")?.ridesOn).toBe("poisoned");
  });

  it("reads a target named with its condition", () => {
    expect(DDBDescriptions.noHealing("Failure: 7 (2d6) Necrotic damage, and the frightened target can't regain Hit Points until the end of its next turn.")?.expiry).toBe("targetEnd");
  });

  it.each([
    ["a While lead", "While poisoned in this way, the target can't regain hit points.", "poisoned"],
    ["a poison lead", "Hit: 7 (1d8 + 3) Piercing damage, and the target has the Poisoned condition until the start of the imp's next turn. Until this poison ends, the target can't regain Hit Points.", "poisoned"],
    ["an ended curse", "The target must succeed on a DC 15 Constitution saving throw or be cursed. Until the curse is ended, the target can't regain hit points.", "cursed"],
    ["a poison of the effect", "On a failed save, the creature is poisoned. While poisoned by this effect, a creature can't regain hit points.", "poisoned"],
    ["a later stage", "A creature that fails twice is cursed. A creature cursed in this way takes 5 (1d10) Necrotic damage and can't regain hit points.", "cursed"],
  ])("ties healing to the condition named by %s", (_label, text, condition) => {
    expect(DDBDescriptions.noHealing(text)?.ridesOn).toBe(condition);
  });

  it.each([
    ["the monster's own", "The swarm can't regain hit points or gain temporary hit points."],
    ["a way round it", "Until the disease is cured, the target can't regain hit points except by magical means."],
    ["a condition on it", "The creature can't regain hit points unless it is underwater."],
    ["a source", "The ghoul can't regain Hit Points from that corpse again."],
    ["a two-word monster", "The target takes 5 (1d10) Necrotic damage, but the hollow knight can't regain Hit Points until the end of its next turn."],
    ["an aura with no end", "Creatures within 30 feet of the gravewight can't regain hit points."],
    ["a line with no end", "Creatures in the line have Vulnerability to Necrotic damage and can't regain Hit Points."],
    ["only a target dropped to 0", "A target reduced to 0 hit points by this damage becomes stable but can't regain hit points."],
    ["revived allies", "These creatures return to life with 1 hit point, but they can't regain hit points."],
    ["the monster's own condition", "The target takes 8 (1d8 + 4) Force damage. The knight becomes Poisoned for 1 minute. While Poisoned, it can't regain Hit Points."],
  ])("reads nothing for %s", (_label, text) => {
    expect(DDBDescriptions.noHealing(text)).toBeNull();
  });
});

describe("DDBDescriptions.noReactions", () => {
  it("reads a repeat save's automatic-success cap from a later sentence", () => {
    const result = DDBDescriptions.noReactions("Failure: The target can't take Reactions and drips with brine. It repeats the save at the end of each of its turns, ending the effect on itself on a success. After 10 minutes, it succeeds automatically.");
    expect(result).toMatchObject({ seconds: 600, expiry: null });
    expect(DDBDescriptions.noReactions("Failure: The target can't take Reactions. Success: It succeeds automatically after 1 minute.")).toMatchObject({ seconds: null });
  });

  it.each([
    ["a loss on a hit", "Hit: 10 (2d6 + 3) Lightning damage, and the target can't take Reactions until the start of its next turn."],
    ["a loss beside a speed penalty", "Failure: The target's Speed is halved, it can't take Reactions, and it can take either an action or a Bonus Action on its turn, not both."],
    ["a 2014 loss after a save", "The target must succeed on a DC 13 Wisdom saving throw, or it can't take reactions until the end of its next turn."],
    ["an inability", "Each creature in that area must succeed on a DC 15 Constitution saving throw or take 14 (4d6) cold damage and be unable to use reactions."],
    ["a lost Bonus Action or Reaction", "Until the end of its next turn, the target can't take a Bonus Action or Reaction."],
    ["a lost ability", "If the target is a creature, it must succeed on a DC 13 Constitution saving throw or lose the ability to use reactions."],
  ])("reads %s", (_label, text) => {
    const result = DDBDescriptions.noReactions(text);
    expect(result).not.toBeNull();
    expect(result?.ridesOn).toBeNull();
  });

  it("reads the duration", () => {
    const result = DDBDescriptions.noReactions("Hit: 10 (2d6 + 3) Lightning damage, and the target can't take Reactions until the start of its next turn.");
    expect(result?.expiry).toBe("targetStart");
  });

  it.each([
    ["a While lead", "While Charmed, the target obeys the monster's commands and can't take Reactions."],
    ["a conditioned subject", "The charmed target is under the monster's control and can't take reactions."],
  ])("ties a loss to the condition named by %s", (_label, text) => {
    expect(DDBDescriptions.noReactions(text)?.ridesOn).toBe("charmed");
  });

  it("reads a creature check before the loss", () => {
    const result = DDBDescriptions.noReactions("If the target is a creature, it can't take reactions until the start of its next turn, and lightning jumps to another creature.");
    expect(result).not.toBeNull();
  });

  it.each([
    ["a success clause", "On a successful save, the target can't take reactions until the end of its next turn."],
    ["a prerequisite", "If the target can't take a reaction, it takes 5 (1d10) psychic damage."],
    ["a prerequisite after another", "If no creatures are within reach, or the target can't take a reaction, it takes 5 (1d10) psychic damage."],
    ["the monster in its shell", "While in its shell, the turtle is prone, it has disadvantage on Dexterity saving throws, and it can't take reactions."],
    ["the monster's own penalty", "The brute can't take Reactions."],
    ["a reaction usable regardless", "It can use this Reaction even if it is otherwise unable to take Reactions."],
    ["a reaction mentioned in passing", "It can't glide while carrying heavy objects (though it can drop any held items as part of its reaction)."],
  ])("reads nothing from %s", (_label, text) => {
    expect(DDBDescriptions.noReactions(text)).toBeNull();
  });
});

describe("DDBDescriptions.saveDisadvantage", () => {
  it.each([
    ["Hit: 7 (2d6) Necrotic damage, and the target has disadvantage on saving throws until the start of the warden's next turn.", "sourceStart"],
    ["Hit: 7 (2d6) Necrotic damage, and the target has Disadvantage on all saving throws until the end of the warden's next turn.", "sourceEnd"],
  ])("reads every save's Disadvantage: %s", (text, expiry) => {
    expect(DDBDescriptions.saveDisadvantage(text)).toMatchObject({ ridesOn: null, expiry });
  });

  it.each([
    ["Hit: 7 (2d6) Psychic damage, and the target has disadvantage on Wisdom saving throws until the end of the warden's next turn.", ["wis"], "sourceEnd"],
    ["Each creature must make a DC 11 Charisma saving throw, taking 5 (2d4) damage on a failed save. A target that fails also has disadvantage on Constitution saving throws until the end of its next turn.", ["con"], "targetEnd"],
    ["Hit: 7 (2d6) Cold damage, and the target has Disadvantage on Strength and Dexterity saving throws until the end of its next turn.", ["str", "dex"], "targetEnd"],
  ])("reads the named abilities' save Disadvantage: %s", (text, saves, expiry) => {
    expect(DDBDescriptions.saveDisadvantage(text)).toMatchObject({ ridesOn: null, expiry, saves, deathSaves: false });
  });

  it("reads the abilities from the sentence whose penalty it took", () => {
    const text = "The warden has disadvantage on Wisdom saving throws against spells. Hit: 7 (2d6) Cold damage, and the target has disadvantage on Constitution saving throws until the end of its next turn.";
    expect(DDBDescriptions.saveDisadvantage(text)).toMatchObject({ saves: ["con"] });
  });

  it("reads every save's Disadvantage with every ability and death saves", () => {
    expect(DDBDescriptions.saveDisadvantage("Hit: 7 (2d6) Necrotic damage, and the target has disadvantage on saving throws until the start of the warden's next turn."))
      .toMatchObject({ saves: ["str", "dex", "con", "int", "wis", "cha"], deathSaves: true });
  });

  it.each([
    "Hit: 7 (2d6) Cold damage, and the target has Disadvantage on saving throws to maintain Concentration until the end of its next turn.",
    "Hit: 7 (2d6) Fire damage, and the target has disadvantage on saving throws against spells for 1 minute.",
    "Failure: The target has disadvantage on saving throws and ability checks that use Wisdom for the duration.",
    "The warden has disadvantage on saving throws until the end of its next turn.",
    "Hit: 7 (2d6) Fire damage, and the target has disadvantage on Wisdom saving throws against being frightened for 1 minute.",
    "The warden has disadvantage on Wisdom saving throws until the end of its next turn.",
    "On a failure, the target suffers one of the following effects of the warden's choice: Sickly. The target has disadvantage on Constitution saving throws.",
    "Creatures that are cursed by the warden (see Test Blade) have disadvantage on Charisma saving throws.",
  ])("leaves saves in particular and the monster's own penalty: %s", (text) => {
    expect(DDBDescriptions.saveDisadvantage(text)).toBeNull();
  });
});

describe("DDBDescriptions.attackDisadvantage", () => {
  it("reads the target's Disadvantage beside a speed penalty, with its duration", () => {
    const result = DDBDescriptions.attackDisadvantage("Failure: 14 (4d6) Cold damage. Until the start of the yeti's next turn, the target's Speed is halved, and it has Disadvantage on attack rolls. Success: Half damage only.");
    expect(result).toMatchObject({ ridesOn: null, expiry: "sourceStart" });
  });

  const ALL = ["str", "dex", "con", "int", "wis", "cha"];
  it.each([
    ["attack rolls and saving throws until the end of its next turn", false, ALL, true],
    ["attack rolls, ability checks, and saving throws made before the start of the bard's next turn", true, ALL, true],
    ["attack rolls and ability checks until the start of its next turn", true, [], false],
    ["attack rolls and on ability checks that rely on sight", false, [], false],
    ["attack rolls, ability checks, and saving throws that use Strength until the curse ends", false, [], false],
    ["attack rolls and Dexterity saving throws", false, ["dex"], false],
    ["attack rolls, Strength ability checks, and Strength and Constitution saving throws", false, ["str", "con"], false],
  ])("reads the other rolls listed in 'Disadvantage on %s'", (list, checks, saves, deathSaves) => {
    expect(DDBDescriptions.attackDisadvantage(`Hit: 7 (2d6) Necrotic damage, and the target has Disadvantage on ${list}.`))
      .toMatchObject({ checks, saves, deathSaves });
  });

  it("reads an area's penalty on each creature within it", () => {
    expect(DDBDescriptions.attackDisadvantage("Failure: Each creature within the cloud has Disadvantage on attack rolls until the end of its next turn.")?.expiry).toBe("targetEnd");
  });

  it("reads the saves from the target's own sentence, not the monster's", () => {
    expect(DDBDescriptions.attackDisadvantage("The brute has Disadvantage on attack rolls and saving throws until its next turn. Hit: 7 (2d6) Cold damage, and the target has Disadvantage on attack rolls and Dexterity saving throws until the end of its next turn."))
      .toMatchObject({ saves: ["dex"], deathSaves: false });
  });

  it("reads a penalty after 'If the target is a creature,'", () => {
    expect(DDBDescriptions.attackDisadvantage("Hit: 7 (2d6) Cold damage. If the target is a creature, it has Disadvantage on attack rolls until the end of its next turn.")?.expiry).toBe("targetEnd");
  });

  it("reads a hit's Disadvantage", () => {
    expect(DDBDescriptions.attackDisadvantage("Hit: 7 (2d6) Radiant damage, and the target has Disadvantage on attack rolls until the end of its next turn.")?.expiry).toBe("targetEnd");
  });

  it("ends a penalty on rolls 'made before the start' of the monster's turn then", () => {
    expect(DDBDescriptions.attackDisadvantage("Each target must make a DC 13 Charisma saving throw or have disadvantage on attack rolls and ability checks made before the start of the bard's next turn.")?.expiry).toBe("sourceStart");
  });

  it("ties a penalty on 'creatures under this curse' to the curse", () => {
    expect(DDBDescriptions.attackDisadvantage("The target must succeed on a DC 13 Wisdom saving throw or become cursed until the end of the slime's next turn. Creatures under this curse have disadvantage on attack rolls and saving throws."))
      .toMatchObject({ ridesOn: "cursed", deathSaves: true });
  });

  it("reads a count-gated penalty that waits on a save", () => {
    expect(DDBDescriptions.attackDisadvantage("If the same creature is hit twice with this attack on a turn, it must succeed on a DC 13 Constitution saving throw or have Disadvantage on attack rolls until the end of its next turn.")?.expiry).toBe("targetEnd");
  });

  it("reads a penalty the creatures that see the monster save against", () => {
    expect(DDBDescriptions.attackDisadvantage("Each creature that can see the glarebeast must succeed on a DC 13 Wisdom saving throw or have Disadvantage on attack rolls until the end of its next turn.")?.expiry).toBe("targetEnd");
  });

  it("reads a penalty on all the creatures in the area", () => {
    expect(DDBDescriptions.attackDisadvantage("Failure: All creatures in the cone have Disadvantage on attack rolls until the end of their next turn.")?.expiry).toBe("targetEnd");
  });

  it("reads a penalty on targets after a but", () => {
    expect(DDBDescriptions.attackDisadvantage("Hit: The brute pushes each creature in the line, but the targets have Disadvantage on attack rolls until the end of their next turn.")).not.toBeNull();
  });

  it.each([
    ["; it has", "Hit: 7 (2d6) Cold damage, and the target has Disadvantage on attack rolls; it has Advantage on saving throws until the end of its next turn.", []],
    [", and that creature has", "Hit: 7 (2d6) Cold damage, and the target has Disadvantage on attack rolls, and that creature has Advantage on saving throws until the end of its next turn.", []],
    [", and it has Disadvantage", "Hit: 7 (2d6) Cold damage, and the target has Disadvantage on attack rolls, and it has Disadvantage on Dexterity saving throws until the end of its next turn.", ["dex"]],
  ])("ends the roll list at a clause of its own (%s)", (_label, text, saves) => {
    expect(DDBDescriptions.attackDisadvantage(text)).toMatchObject({ saves, checks: false });
  });

  it("stops the roll list and its duration at a clause of its own", () => {
    expect(DDBDescriptions.attackDisadvantage("Hit: 7 (2d6) Cold damage, and the target has Disadvantage on attack rolls; it has Advantage on saving throws until the end of its next turn."))
      .toMatchObject({ saves: [], deathSaves: false, checks: false, seconds: null, expiry: null });
  });

  it.each([
    ["Disadvantage against one creature", "Hit: 7 (2d6) Psychic damage, and the target has Disadvantage on attack rolls against the hag until the end of its next turn."],
    ["the monster's own penalty", "While in sunlight, the brute has Disadvantage on attack rolls."],
    ["Disadvantage on attacks made against others", "Until the start of the ghoul's next turn, the target has Disadvantage on attack rolls made against creatures other than the ghoul."],
    ["a list the monster picks from", "The target must succeed on a DC 15 Wisdom saving throw or have Disadvantage on attack rolls, ability checks, or saving throws (the idol's choice) until the end of its next turn."],
    ["a success clause", "On a successful save, the target has Disadvantage on attack rolls until the end of its next turn."],
    ["the monster's own penalty in a paragraph glued to the hit's", "Hit: 5 (1d6 + 2) Piercing damage, and the target takes an extra 7 (2d6) Psychic damage.On its turn, the brute has disadvantage on attack rolls if no creature has damaged it."],
    ["a penalty only some targets suffer", "Hit: 9 (2d6 + 2) Piercing damage. While missing half or more of its eyes, the target has disadvantage on attack rolls until its sight is restored."],
    ["a penalty for being hit twice", "Hit: 12 (2d8 + 3) Bludgeoning damage. If the same creature is hit twice with this attack on a turn, they have disadvantage on attack rolls until the end of their next turn."],
    ["someone other than the target", "Failure: The target drops one object it is holding. For 1 minute, the object burns and any creature holding the object has Disadvantage on attack rolls and saving throws."],
    ["the creatures that see the monster", "Glare. All creatures that can see the glarebeast have Disadvantage on attack rolls while they stand within 20 feet of it."],
    ["the monster's own penalty after a but", "Hit: The target takes 7 (2d6) Psychic damage but the brute has Disadvantage on attack rolls until the end of its next turn."],
    ["a count of failed saves", "If the target fails its saving throw three times, it has Disadvantage on attack rolls until it finishes a Long Rest."],
    ["a count with saves only in the penalty", "Hit: 12 (2d8 + 3) Bludgeoning damage. If the same creature is hit twice with this attack on a turn, the target has Disadvantage on attack rolls and Dexterity saves until the end of its next turn."],
  ])("reads nothing from %s", (_label, text) => {
    expect(DDBDescriptions.attackDisadvantage(text)).toBeNull();
  });
});

describe("DDBDescriptions.parseStatusCondition immunity durations", () => {
  it("does not time a condition by the immunity a success grants", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Constitution Saving Throw: DC 12. Failure: The target is cursed. Success: The target is immune to this curse for 24 hours.", fallbacks: true });
    expect(result.condition).toBe("cursed");
    expect(result.duration.value).toBeNull();
  });

  it("keeps the condition's own duration", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Failure: The target has the Frightened condition for 1 minute. Success: The target is immune to this effect for 24 hours.", fallbacks: true });
    expect(result.duration.value).toBe(1);
    expect(result.duration.units).toBe("minutes");
  });
});

describe("DDBDescriptions.parseStatusCondition immunity clauses", () => {
  it("keeps a duration before an 'unless it is immune to' clause", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "The target must succeed on a DC 13 Constitution saving throw or take 10 (3d6) cold damage and then be paralyzed for 1 minute, unless it is immune to cold damage. If the saving throw is successful, the target is immune to this gaze for 1 hour.", fallbacks: true });
    expect(result.condition).toBe("paralyzed");
    expect(result.duration.value).toBe(1);
    expect(result.duration.units).toBe("minutes");
  });
});

describe("DDBDescriptions.parseStatusCondition death saving throws", () => {
  it("reads no Dead status from a death saving throw trigger", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "When a creature within 30 feet fails a death saving throw or dies, the cultist chooses a creature within 30 feet, and that creature regains 7 (2d6) hit points." });
    expect(result.success).toBe(false);
  });
});

describe("DDBDescriptions.parseStatusCondition staged failures", () => {
  it("reads the first failure's condition, not the second's", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Wisdom Saving Throw: DC 11, one creature. First Failure: The target has the Charmed condition. Second Failure: The target has the Stunned condition in place of being Charmed.", fallbacks: true });
    expect(result.condition).toBe("charmed");
  });

  it("does not read a later stage's condition that follows its damage", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Wisdom Saving Throw: DC 11, one creature. First Failure: The target's Speed is halved. Second Failure: The target takes 3 (1d6) Psychic damage and has the Stunned condition.", fallbacks: true });
    expect(result.condition).toBeNull();
  });

  it("reads a failure that says the target gains the condition", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "The test wight stares at one creature. Wisdom Saving Throw: DC 12. Failure: The target gains the Frightened condition until the end of the wight's next turn.", fallbacks: true });
    expect(result.condition).toBe("frightened");
  });

  it("keeps a later stage's duration off the first failure's condition", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Constitution Saving Throw: DC 13. First Failure: The creature has the Restrained condition. The target repeats the save at the end of its next turn. Second Failure: The target has the Stunned condition for 1 hour.", fallbacks: true });
    expect(result.condition).toBe("restrained");
    expect(result.duration.value).toBeNull();
  });

  it("keeps a later stage's automatic-success cap off the first failure's turn expiry", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Wisdom Saving Throw: DC 12, each creature in a 10-foot Cone. First Failure: The target has the Incapacitated condition until the end of its next turn, when it repeats the save. Second Failure: The target has the Stunned condition, and it repeats the save at the end of each of its turns, ending the effect on itself on a success. After 1 minute, it succeeds automatically.", fallbacks: true });
    expect(result.duration.value).toBeNull();
    expect(result.expiry).toBe("targetEnd");
  });

  it.each(["gains", "has"])("does not read a later stage's condition as the first failure's ('%s the')", (verb) => {
    const result = DDBDescriptions.parseStatusCondition({ text: `Constitution Saving Throw: DC 13, one creature. First Failure: The target's Speed is halved until the end of its next turn. Second Failure: The target ${verb} the Petrified condition.`, fallbacks: true });
    expect(result.condition).toBeNull();
  });
});

describe("DDBDescriptions.parseStatusCondition prerequisites, hits and roll tables", () => {
  it("reads 'unless <Name> is incapacitated' as the aura's prerequisite and 'Unless the save succeeds' as the failure", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Any creature hostile to Testra that starts its turn within 20 feet of her must make a DC 20 Wisdom saving throw, unless Testra is incapacitated. Unless the save succeeds, the creature is frightened until the start of its next turn.", fallbacks: true });
    expect(result.condition).toBe("frightened");
  });

  it("reads a condition a hit imposes with no save", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Melee Weapon Attack: +4 to hit, reach 10 ft., one target. Hit: 9 (2d6 + 2) slashing damage, and if the target is a Medium or smaller creature, it is also paralyzed for 1 minute.", fallbacks: true });
    expect(result.condition).toBe("paralyzed");
  });

  it("reads a hit's condition beside a two-handed damage alternative", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 8 (1d10 + 3) bludgeoning damage, or 9 (1d12 + 3) bludgeoning damage if used with two hands, and the target is blinded until the end of its next turn.", fallbacks: true });
    expect(result.condition).toBe("blinded");
  });

  it("reads a hit's condition limited to a size", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Ranged Weapon Attack: +4 to hit, range 5/15 ft., one target. Hit: The target is restrained if it is Medium or smaller.", fallbacks: true });
    expect(result.condition).toBe("restrained");
  });

  it("does not read a hit's rider that needs a state the target may not have", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Melee Weapon Attack: +4 to hit, reach 10 ft., one target. Hit: 9 (2d6 + 2) slashing damage, and if the target is already prone, it is paralyzed for 1 minute.", fallbacks: true });
    expect(result.condition).toBeNull();
  });

  it.each([
    ["after the condition", "Melee Weapon Attack: +4 to hit, reach 10 ft., one target. Hit: 9 (2d6 + 2) slashing damage, and the target is paralyzed for 1 minute if it is already prone."],
    ["inside a creature clause", "Melee Weapon Attack: +4 to hit, reach 10 ft., one target. Hit: 9 (2d6 + 2) slashing damage, and if the target is a creature that is already prone, it is paralyzed for 1 minute."],
  ])("does not read a hit's rider needing a state %s", (_label, text) => {
    expect(DDBDescriptions.parseStatusCondition({ text, fallbacks: true }).condition).toBeNull();
  });

  it("does not read a later failure stage's condition under a qualified 2024 header", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Strength or Dexterity Saving Throw (target's choice): DC 16, one creature. First Failure: 7 (2d6) Bludgeoning damage. Second Failure: 7 (2d6) Bludgeoning damage plus the Paralyzed condition.", fallbacks: true });
    expect(result.condition).not.toBe("paralyzed");
  });

  it("does not read the targets a qualified 2024 save header may choose as its condition", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Strength or Dexterity Saving Throw (target's choice): DC 16, one creature that is Grappled by the test bird. Failure: The target is moved 10 feet.", fallbacks: true });
    expect(result.condition).toBeNull();
  });

  it.each([
    ["a longer named subject knocked prone", "Each creature within 30 feet of the test ash lord must make a DC 15 Strength saving throw, unless the test ash lord is knocked prone. On a success, nothing happens."],
    ["a named subject with a condition", "Each creature within 30 feet of Testra must make a DC 15 Wisdom saving throw, unless Testra has the Incapacitated condition. On a success, nothing happens."],
  ])("does not read %s in a prerequisite as the save's condition", (_label, text) => {
    expect(DDBDescriptions.parseStatusCondition({ text, fallbacks: true }).condition).toBeNull();
  });

  it("reads a failure's condition beside a plain roll", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "The test wisp must make a DC 13 Wisdom saving throw. On a failed save, it rolls a d4, takes that much psychic damage, and is frightened for 1 minute.", fallbacks: true });
    expect(result.condition).toBe("frightened");
  });

  it("does not read a hit's prerequisite as its condition", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (2d4 + 2) piercing damage, or 12 (4d4 + 2) piercing damage if the target is prone.", fallbacks: true });
    expect(result.condition).toBeNull();
  });

  it("does not read one row of a rolled table as the failure's condition", () => {
    const result = DDBDescriptions.parseStatusCondition({ text: "Each creature that starts its turn within 20 feet of the test horror must make a DC 14 Wisdom saving throw. Unless the save succeeds, the creature rolls a d8 to determine what it does during the current turn: 1-4: The creature is stunned until the end of the turn. 5-8: The creature does nothing.", fallbacks: true });
    expect(result.condition).toBeNull();
  });
});

describe("DDBDescriptions.saveAdvantageConditions", () => {
  it.each([
    ["a 2024 avoid-or-end condition", "You have Advantage on saving throws you make to avoid or end the Charmed condition.", ["charmed"], false],
    ["a 2014 'against being' pair", "You have advantage on saving throws against being charmed or frightened.", ["charmed", "frightened"], false],
    ["a conditions list", "You have advantage on saving throws against the charmed and frightened conditions.", ["charmed", "frightened"], false],
    ["a status before a resistance clause", "You have advantage on saving throws against being poisoned, and you have resistance to poison damage.", ["poisoned"], false],
    ["2014 poison in general", "You have advantage on saving throws against poison, and you have resistance against poison damage.", ["poisoned"], true],
    ["an avoid-having wording", "In addition, you have Advantage on saving throws made to avoid having the Prone condition.", ["prone"], false],
    ["a sleep clause after the status", "You have advantage on saving throws against being charmed, and magic can't put you to sleep.", ["charmed"], false],
    ["a long list with sleep", "You have advantage on saving throws against being charmed, frightened, paralyzed, poisoned, stunned, or put to sleep.", ["charmed", "frightened", "paralyzed", "poisoned", "stunned"], false],
    ["saves after initiative rolls", "Lit by the lantern, the test hound has advantage on initiative rolls and saving throws against being blinded or deafened.", ["blinded", "deafened"], false],
    ["saves after an escape check", "While wet, the test frog has advantage on ability checks and saving throws made to escape a net and saving throws to avoid being stunned.", ["stunned"], false],
  ])("reads %s", (_label, text, statuses, poison) => {
    expect(DDBDescriptions.saveAdvantageConditions(text)).toEqual({ statuses, poison });
  });

  it.each([
    ["disadvantage", "You gain a bonus to Dexterity saving throws but have Disadvantage on saving throws you make to avoid or end the Charmed condition."],
    ["one ability's saves", "You have Advantage on Dexterity saving throws unless you have the Incapacitated condition."],
    ["saves against spells", "You have advantage on saving throws against spells and other magical effects."],
    ["a save only to end a condition", "You have Advantage on saving throws that you make to end the Grappled condition."],
    ["disease only", "You have advantage on saving throws against disease."],
  ])("reads nothing from %s", (_label, text) => {
    expect(DDBDescriptions.saveAdvantageConditions(text).statuses).toEqual([]);
  });
});

describe("DDBDescriptions monster magic wordings", () => {
  it.each([
    "The glimmerkin magically emits a wave of thought. Each creature within 30 feet must succeed on a DC 13 Wisdom saving throw.",
    "The warden shoots one of the following magical rays at a creature it can see.",
    "The target must succeed on a DC 12 Charisma saving throw against this magic or be charmed for 1 hour.",
    "Lair Actions. The bog queen takes one of the following magical effects.",
  ])("reads the feature's own magic: %s", (text) => {
    expect(DDBDescriptions.describesOwnMagic(text)).toBe(true);
  });

  it.each([
    "The target can't regain hit points until the curse is lifted by a remove curse spell or other magic.",
    "The mire hound has advantage on saving throws against spells and other magical effects.",
    "Hit: 6 (1d8 + 2) piercing damage. A creature that can see through magical darkness ignores the gloom.",
    "If the target is carrying a magic item, it must succeed on a DC 13 Strength saving throw or drop it.",
    "The thornback's weapon attacks are magical. Hit: 5 (1d6 + 2) slashing damage.",
    "The rot persists until it is removed by magic or the target dies.",
    "Hit: 7 (1d10 + 2) bludgeoning damage, and the target can't regain hit points from magic or rest.",
    "Melee Weapon Attack: +4 to hit, reach 5 ft. Hit: 4 (1d4 + 2) piercing damage.",
  ])("ignores other magic: %s", (text) => {
    expect(DDBDescriptions.describesOwnMagic(text)).toBe(false);
  });

  it("reads an attack that makes itself magical", () => {
    expect(DDBDescriptions.declaresOwnAttackMagical("Hit: 5 (1d6 + 2) slashing damage. This attack is magical.")).toBe(true);
    expect(DDBDescriptions.declaresOwnAttackMagical("The spear of wind is considered a magic weapon and deals 9 (2d8) piercing damage.")).toBe(true);
    expect(DDBDescriptions.declaresOwnAttackMagical("Hit: 5 (1d6 + 2) slashing damage, and the magical curse takes hold.")).toBe(false);
  });

  it.each([
    ["The bramble knight's weapon attacks are magical.", ["weapon"]],
    ["Its Slam attacks are magical.", ["slam"]],
    ["The monk's unarmed strikes are magical.", ["unarmed"]],
    ["The Lantern Saint’ weapon attacks are magical.", ["weapon"]],
    ["The wisp's attacks are magical.", [""]],
    ["The warden's blades glow, and its Tail Spike attacks are magical.", ["tail spike"]],
    ["While its ember count is 3 or higher, the warden's weapon attacks are magical.", []],
    ["The warden has advantage on saving throws against spells.", []],
    ["The warden's slam attacks are treated as magical for the purpose of bypassing resistance.", ["slam"]],
    ["Until the start of the warden's next turn, the target's attacks are treated as magical.", []],
    ["The warden touches an ally. The ally's attacks are treated as magical.", []],
    ["In the warden's grip, its maul is magical and hits harder.", ["maul"]],
    ["The warden's attacks with its Ember Pike are magical.", ["ember pike"]],
    ["The warden's breath fills the room, and its area is magical darkness.", []],
    ["The warden's weapon attacks are magical, and its blade is magical.", ["weapon", "blade"]],
    ["The test knight's weapon attacks are imbued with pale star fire and magical.", ["weapon"]],
  ])("reads the attacks a trait makes magical: %s", (text, scopes) => {
    expect(DDBDescriptions.magicalAttackScopes(text)).toEqual(scopes);
  });

  it("reads the attacks a trait makes adamantine", () => {
    const text = "The warden's slam attacks are treated as magical and adamantine for the purpose of bypassing resistance.";
    expect(DDBDescriptions.magicalAttackScopes(text, "adamantine")).toEqual(["slam"]);
    expect(DDBDescriptions.magicalAttackScopes("The warden's slam attacks are treated as magical.", "adamantine")).toEqual([]);
  });
});

describe("DDBDescriptions.GLUED_SENTENCE", () => {
  const split = (text: string) => text.replace(DDBDescriptions.GLUED_SENTENCE, " ");

  it("puts a space back between joined paragraphs and before a joined numbered option", () => {
    expect(split("takes 3 damage.On its turn it moves.")).toBe("takes 3 damage. On its turn it moves.");
    expect(split("equal to the damage dealt.4: Test Boon. The cultist")).toBe("equal to the damage dealt. 4: Test Boon. The cultist");
  });

  it("leaves a decimal or a number with no option label alone", () => {
    expect(split("weighs 2.5 pounds.")).toBe("weighs 2.5 pounds.");
    expect(split("a range of 30/120 ft.10 arrows")).toBe("a range of 30/120 ft.10 arrows");
  });
});
