// @vitest-environment jsdom
import { MonsterEnrichers } from "../../../src/parser/enrichers/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

const { Pounce, Rampage, Etherealness, SneakAttack, DeathThroes, Possession, Fling, Detect, HeatedBody, Echolocation } = MonsterEnrichers.Generic;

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

  it("Pounce reads a Trampling Charge's gore and leaves the 2024 recharge charge alone", () => {
    const charge = enricherFor(Pounce, "Trampling Charge", "If the lurker moves at least 20 feet straight toward a creature and then hits it with a gore attack on the same turn, that target must succeed on a DC 13 Strength saving throw or be knocked prone. If the target is prone, the lurker can make one stomp attack against it as a bonus action.", { type: "special", activation: "bonus", isSave: true });
    expect(charge.activity).toEqual({
      activationType: "special",
      activationCondition: "Hit with a gore attack after moving at least 20 feet straight toward the target on the same turn.",
    });
    const hooves = enricherFor(Pounce, "Trampling Charge", "If the lurker moves at least 20 feet straight toward a creature and then hits it with a hooves attack on the same turn, that target must succeed on a DC 14 Strength saving throw or be knocked prone.", { type: "special", isSave: true });
    expect(hooves.activity.activationCondition).toBe("Hit with a hooves attack after moving at least 20 feet straight toward the target on the same turn.");
    const recharge = enricherFor(Pounce, "Trampling Charge", "The lurker moves up to its Speed and can move through the spaces of Medium or smaller creatures. Each creature whose space the lurker enters is targeted once by the following effect. Strength Saving Throw: DC 14. Failure: 7 (1d6 + 4) Bludgeoning damage, and the target has the Prone condition.", { type: "bonus", isSave: true });
    expect(recharge.activity).toBeNull();
  });

  it("Echolocation zeroes blindsight while Deafened, for each wording", () => {
    const multiply = { key: "system.attributes.senses.ranges.blindsight", value: "1 - @statuses.deafened", type: "multiply", priority: 20 };
    for (const text of ["The lurker can't use its blindsight while deafened.", "The lurkers can't use their blindsight while deafened.", "The lurker can't use its Blindsight while it has the Deafened condition."]) {
      const effects = enricherFor(Echolocation, "Echolocation", text).effects;
      expect(effects, text).toHaveLength(1);
      expect(effects[0].options.transfer).toBe(true);
      expect(effects[0].options.disabled).toBeUndefined();
      expect(effects[0].changes).toEqual([multiply]);
    }
    expect(enricherFor(Echolocation, "Echolocation", "The lurker hears the shape of the cave around it.").effects).toEqual([]);
  });

  it("Echolocation that grants the sense raises the range, disabled when limited to a form", () => {
    const upgrade = { key: "system.attributes.senses.ranges.blindsight", value: "45", type: "upgrade", priority: 10 };
    const text = "The lurker has blindsight out to a range of 45 feet as long as it's not deafened.";
    const always = enricherFor(Echolocation, "Echolocation", text).effects;
    expect(always[0].options.disabled).toBeUndefined();
    expect(always[0].changes[0]).toEqual(upgrade);
    expect(always[0].changes[1].type).toBe("multiply");
    const form = enricherFor(Echolocation, "Echolocation (Moth or Hybrid Form Only)", text).effects;
    expect(form[0].options.disabled).toBe(true);
    expect(form[0].options.description).toContain("Moth or Hybrid Form");
    expect(form[0].changes[0]).toEqual(upgrade);
  });

  it("Heated Body takes the touch as its Special activation's condition", () => {
    const touch = enricherFor(HeatedBody, "Heated Body", "A creature that touches the lurker or hits it with a melee attack while within 5 feet of it takes 4 (1d8) fire damage.", { type: "special" });
    expect(touch.activity).toEqual({
      activationType: "special",
      activationCondition: "When a creature touches the lurker or hits it with a melee attack while within 5 feet of it.",
    });
    const flat = enricherFor(HeatedBody, "Heated Body", "A creature that ends its turn grappling the lurker takes 1 fire damage.", { type: "special" });
    expect(flat.activity.activationCondition).toBe("When a creature ends its turn grappling the lurker.");
    expect(enricherFor(HeatedBody, "Heated Body", "The lurker sheds dim light in a 10-foot radius.", { type: "special" }).activity).toBeNull();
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
