// @vitest-environment jsdom
import { MonsterEnrichers } from "../../../src/parser/enrichers/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

const { Pounce, Rampage, Etherealness, SneakAttack, DeathThroes, Possession, Fling, Detect } = MonsterEnrichers.Generic;

beforeAll(() => installActivityConfigStubs());

type TEnricher = new (options: any) => any;

function enricherFor(
  Enricher: TEnricher,
  name: string,
  text: string,
  {
    type = "action",
    activation = type,
    isSave = false,
    isAttack = false,
    damageParts = [],
  }: { type?: string; activation?: string; isSave?: boolean; isAttack?: boolean; damageParts?: any[] } = {},
): any {
  return makeEnricherData(Enricher, {
    name,
    actions: null,
    ddbParser: {
      strippedHtml: text,
      type,
      isSave,
      isAttack,
      actionData: { activation: { type: activation, value: null, condition: "" }, damageParts, healingParts: [] },
    },
  });
}

describe("monster triggered actions", () => {
  it("Pounce makes the charge save a Special activation and leaves the legendary move alone", () => {
    const trait = enricherFor(
      Pounce,
      "Pounce",
      "If the lurker moves at least 20 feet straight toward a creature and then hits it with a claw attack on the same turn, that target must succeed on a DC 13 Strength saving throw or be knocked prone. If the target is prone, the lurker can make one bite attack against it as a bonus action.",
      { type: "special", activation: "bonus", isSave: true },
    );
    expect(trait.activity).toEqual({
      activationType: "special",
      activationCondition: "Hit with a claw attack after moving at least 20 feet straight toward the target on the same turn.",
    });
    const toward = enricherFor(
      Pounce,
      "Pounce",
      "If the lurker moves at least 20 feet toward a creature and then hits it with a claw attack on the same turn, that target must succeed on a DC 13 Strength saving throw or be knocked prone.",
      { type: "special", isSave: true },
    );
    expect(toward.activity.activationCondition).toBe("Hit with a claw attack after moving at least 20 feet toward the target on the same turn.");
    const claws = enricherFor(Pounce, "Pounce", "If the lurker moves at least 20 feet straight toward a creature and then hits it with its claws attack on the same turn, that target must succeed on a DC 13 Strength saving throw or be knocked prone.", { type: "special", isSave: true });
    expect(claws.activity.activationCondition).toMatch(/^Hit with a claw attack/);
    const legendary = enricherFor(Pounce, "Pounce", "The lurker moves up to half its Speed, and it makes one Rend attack.", { type: "legendary" });
    expect(legendary.activity).toBeNull();
  });

  it("Rampage builds a Bonus Action utility with its trigger, but not for a legendary Rampage", () => {
    const trait = enricherFor(
      Rampage,
      "Rampage",
      "When the lurker reduces a creature to 0 hit points with a melee attack on its turn, the lurker can take a bonus action to move up to half its speed and make a bite attack.",
      { type: "special" },
    );
    expect(trait.type).toBe("utility");
    expect(trait.activity).toMatchObject({
      name: "Rampage",
      activationType: "bonus",
      activationCondition: "When the lurker reduces a creature to 0 hit points with a melee attack on its turn.",
    });
    const legendary = enricherFor(
      Rampage,
      "Rampage (Costs 2 Actions)",
      "The lurker moves up to its speed. Each creature whose space it moves through must make a DC 13 Strength saving throw.",
      { type: "legendary", isSave: true },
    );
    expect(legendary.type).toBeNull();
    expect(legendary.activity).toBeNull();
  });

  it("Etherealness applies the Ethereal status, but not when it casts the spell", () => {
    const shift = enricherFor(Etherealness, "Etherealness", "The lurker enters the Ethereal Plane from the Material Plane, or vice versa.");
    expect(shift.type).toBe("utility");
    expect(shift.effects).toEqual([
      expect.objectContaining({ name: "Ethereal", statuses: ["ethereal"], activityTypesMatch: ["utility"] }),
    ]);
    const spell = enricherFor(Etherealness, "Etherealness", "The lurker casts the Etherealness spell, requiring no spell components. It is on the Ethereal Plane until the spell ends.");
    expect(spell.type).toBeNull();
    expect(spell.effects).toEqual([]);
  });

  it("Sneak Attack drops the ally-distance area and a repeated damage clause", () => {
    const part = (damageString: string) => ({ damageString, part: { number: 2, denomination: 6 } });
    const repeated = enricherFor(
      SneakAttack,
      "Sneak Attack (1/Turn)",
      "The lurker deals an extra 7 (2d6) damage deals an extra 7 (2d6) damage when it hits a target with an attack and has Advantage on the attack roll.",
      { type: "special", damageParts: [part("2d6"), part("2d6")] },
    );
    expect(repeated.activity).toMatchObject({
      activationType: "special",
      activationCondition: expect.stringMatching(/^Once per turn, on a hit with an attack that has Advantage/),
      noTemplate: true,
      rangeType: "any",
      overrideRange: true,
      removeDamageParts: true,
      damageParts: [{ number: 2, denomination: 6 }],
    });
    const single = enricherFor(SneakAttack, "Sneak Attack (1/Turn)", "The lurker deals an extra 7 (2d6) damage.", { type: "special", damageParts: [part("2d6")] });
    expect(single.activity).not.toHaveProperty("damageParts");
    // no 1/Turn in the name or the text: no once-per-turn limit; "weapon attack" is kept
    const unlimited = enricherFor(SneakAttack, "Sneak Attack", "The lurker deals an extra 7 (2d6) damage when it hits a target with a weapon attack and has advantage on the attack roll.", { type: "special", damageParts: [part("2d6")] });
    expect(unlimited.activity.activationCondition).toMatch(/^On a hit with a weapon attack that has Advantage/);
  });

  it("Death Throes triggers on death rather than on a lingering effect's turn start", () => {
    const save = enricherFor(
      DeathThroes,
      "Death Throes",
      "When the lurker is reduced to 0 hit points, it bursts. Each creature within 5 feet of it must succeed on a DC 12 Dexterity saving throw or be covered in acid. A covered creature takes 5 (2d4) acid damage at the start of each of its turns.",
      { type: "special", activation: "turnStart", isSave: true },
    );
    expect(save.activity).toEqual({ activationType: "special", activationCondition: "When the lurker is reduced to 0 hit points." });
    const fallback = enricherFor(DeathThroes, "Death Throes", "The lurker explodes as it dies. Dexterity Saving Throw: DC 15, each creature in a 10-foot Emanation.", { type: "special", isSave: true });
    expect(fallback.activity?.activationCondition).toBe("When the creature dies.");
    const later = enricherFor(DeathThroes, "Death Throes", "The lurker explodes when reduced to 0 Hit Points. Dexterity Saving Throw: DC 15, each creature in a 10-foot Emanation.", { type: "special", isSave: true });
    expect(later.activity?.activationCondition).toBe("When reduced to 0 Hit Points.");
  });

  it("Possession targets one creature with no area", () => {
    const text = "Charisma Saving Throw: DC 13, one Humanoid the lurker can see within 5 feet. Failure: The lurker possesses the target until it ends it as a Bonus Action.";
    expect(enricherFor(Possession, "Possession", text, { type: "action", isSave: true }).activity)
      .toEqual({ noTemplate: true, targetType: "creature", targetCount: "1" });
    expect(enricherFor(Possession, "Possession", "The lurker sighs.", { type: "action" }).activity).toBeNull();
  });

  it("Fling has no area: one held creature is thrown", () => {
    expect(enricherFor(Fling, "Fling", "The lurker throws a Medium or smaller creature Grappled by it to a space it can see within 30 feet of itself.", { isSave: true }).activity)
      .toEqual({ noTemplate: true });
    expect(enricherFor(Fling, "Fling", "The lurker flicks a pebble.").activity).toBeNull();
  });
});

describe("monster legendary actions", () => {
  it("Detect is the check it names, on the monster itself", () => {
    const detect = enricherFor(Detect, "Detect", "The lurker makes a Wisdom (Perception) check.", { type: "legendary" });
    expect(detect.type).toBe("check");
    expect(detect.activity).toEqual({
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { check: { ability: "wis", associated: ["prc"], dc: { calculation: "", formula: "" } } },
    });
  });

  it("Detect offers both skills of an 'or' check and leaves other wordings alone", () => {
    const both = enricherFor(Detect, "Detect", "The lurker makes a Wisdom (Perception) check or a Wisdom (Insight) check.", { type: "legendary" });
    expect(both.activity.data.check).toMatchObject({ ability: "wis", associated: ["prc", "ins"] });
    const other = enricherFor(Detect, "Detect", "The lurker senses the location of each creature within 60 feet.", { type: "legendary" });
    expect(other.type).toBeNull();
    expect(other.activity).toBeNull();
  });
});
