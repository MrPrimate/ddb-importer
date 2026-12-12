// Mock the enricher/activity chain to avoid pulling in the full dependency tree
vi.mock("../../../src/parser/enrichers/mixins/DDBEnricherFactoryMixin", () => ({
  default: class {},
}));
vi.mock("../../../src/parser/activities/mixins/DDBActivityFactoryMixin", () => ({
  default: class {
    additionalActivities: any[] = [];
    documentType: any = null;
    useMidiAutomations = false;
    usesOnActivity = false;
    ignoreActivityGeneration = false;
    forceDefaultActionBuild = false;
    data: any = null;
    activityTypes: any[] = [];
    activities: any[] = [];
  },
}));
vi.mock("../../../src/parser/enrichers/DDBMonsterFeatureEnricher", () => ({
  default: class {
    init() {}
    load() {}
  },
}));
vi.mock("../../../src/parser/lib/_module", async (importOriginal) => {
  const actual = await importOriginal<Record<string, any>>();
  return {
    ...actual,
    DDBReferenceLinker: {
      ...actual.DDBReferenceLinker,
      // the real linker needs compendium indexes; the pin only cares that activity text
      // is put through it
      parseMonsterDescription: vi.fn(async ({ text }: { text: string }) => `linked(${text})`),
    },
  };
});
vi.mock("../../../src/parser/activities/_module", () => ({
  DDBMonsterFeatureActivity: class {},
}));

import DDBMonsterFeature from "../../../src/parser/monster/features/DDBMonsterFeature";

/**
 * Create a mock object with DDBMonsterFeature's prototype chain
 * so that methods calling other prototype methods (e.g. getRange → getReach) work.
 */
function makeFeatureMock(props: Record<string, any>) {
  const mock = Object.create(DDBMonsterFeature.prototype);
  Object.assign(mock, {
    actionData: {
      properties: {},
      range: { value: null, long: null, units: "", reach: null },
    },
    healingAction: false,
    meleeAttack: false,
    rangedAttack: false,
  }, props);
  return mock;
}

// =============================================================================
// getReach - regex extraction of weapon reach
// =============================================================================
describe("DDBMonsterFeature.prototype.getReach", () => {
  it("extracts 10 ft reach", () => {
    const mock = makeFeatureMock({ strippedHtml: "Melee Weapon Attack: +7 to hit, reach 10 ft., one target." });
    expect(mock.getReach()).toBe(10);
  });

  it("returns null for default 5 ft reach", () => {
    const mock = makeFeatureMock({ strippedHtml: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target." });
    expect(mock.getReach()).toBeNull();
  });

  it("returns null when no reach mentioned", () => {
    const mock = makeFeatureMock({ strippedHtml: "Ranged Weapon Attack: +4 to hit, range 80/320 ft." });
    expect(mock.getReach()).toBeNull();
  });

  it("extracts 15 ft reach", () => {
    const mock = makeFeatureMock({ strippedHtml: "Melee Weapon Attack: +11 to hit, reach 15 ft., one target." });
    expect(mock.getReach()).toBe(15);
  });

  it("handles extra spaces in reach notation", () => {
    const mock = makeFeatureMock({ strippedHtml: "reach  10  ft" });
    expect(mock.getReach()).toBe(10);
  });
});

// =============================================================================
// getRange - regex extraction of weapon range
// =============================================================================
describe("DDBMonsterFeature.prototype.getRange", () => {
  it("parses 'range 80/320 ft'", () => {
    const mock = makeFeatureMock({ strippedHtml: "Ranged Weapon Attack: +4 to hit, range 80/320 ft., one target." });
    const range = mock.getRange();
    expect(range.value).toBe(80);
    expect(range.long).toBe(320);
    expect(range.units).toBe("ft");
  });

  it("parses DDB's 'ranged 20/60 ft' misprint", () => {
    const mock = makeFeatureMock({ strippedHtml: "Ranged Weapon Attack: +5 to hit, ranged 20/60 ft., one Large or smaller creature." });
    const range = mock.getRange();
    expect(range.value).toBe(20);
    expect(range.long).toBe(60);
    expect(range.units).toBe("ft");
  });

  it("parses DDB's 'reach N/M ft' misprint on a ranged attack as a range", () => {
    const mock = makeFeatureMock({ strippedHtml: "Ranged Weapon Attack: +6 to hit, reach 30/90 ft., one creature." });
    const range = mock.getRange();
    expect(range.value).toBe(30);
    expect(range.long).toBe(90);
    expect(range.reach).toBeNull();
  });

  it("parses a dual range written in feet", () => {
    const mock = makeFeatureMock({ strippedHtml: "Melee or Ranged Weapon Attack: +4 to hit, reach 5 ft. or ranged 30/90 feet, one target." });
    const range = mock.getRange();
    expect(range.value).toBe(30);
    expect(range.long).toBe(90);
    expect(range.units).toBe("ft");
  });

  it("parses 'range 30 ft./120 ft'", () => {
    const mock = makeFeatureMock({ strippedHtml: "Ranged Weapon Attack: +6 to hit, range 30 ft./120 ft., one target." });
    const range = mock.getRange();
    expect(range.value).toBe(30);
    expect(range.long).toBe(120);
    expect(range.units).toBe("ft");
  });

  it("parses 'range 60 ft' single range", () => {
    const mock = makeFeatureMock({ strippedHtml: "Ranged Spell Attack: +8 to hit, range 60 ft., one creature." });
    const range = mock.getRange();
    expect(range.value).toBe(60);
    expect(range.long).toBeNull();
    expect(range.units).toBe("ft");
  });

  it("parses 'reach 10 ft' weapon with rch property", () => {
    const mock = makeFeatureMock({
      strippedHtml: "Melee Weapon Attack: +7 to hit, reach 10 ft., one target.",
      templateType: "weapon",
    });
    const range = mock.getRange();
    expect(range.reach).toBe(10);
    expect(range.units).toBe("ft");
    expect(mock.actionData.properties.rch).toBe(true);
  });

  it("parses 'reach 5 ft' weapon without rch property", () => {
    const mock = makeFeatureMock({
      strippedHtml: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target.",
      templateType: "weapon",
    });
    const range = mock.getRange();
    expect(range.reach).toBe(5);
    expect(range.units).toBe("ft");
    expect(mock.actionData.properties.rch).toBeFalsy();
  });

  it("parses 'within 10 feet'", () => {
    const mock = makeFeatureMock({ strippedHtml: "each creature within 10 feet must succeed on a saving throw" });
    const range = mock.getRange();
    expect(range.value).toBe(10);
    expect(range.units).toBe("ft");
  });

  it("defaults to 5 ft for melee attack with no range text", () => {
    const mock = makeFeatureMock({ strippedHtml: "The creature slashes with its claws.", meleeAttack: true });
    const range = mock.getRange();
    expect(range.value).toBe(5);
    expect(range.units).toBe("ft");
  });

  it("returns empty range for non-melee with no range text", () => {
    const mock = makeFeatureMock({ strippedHtml: "The creature does something mysterious." });
    const range = mock.getRange();
    expect(range.value).toBeNull();
    expect(range.long).toBeNull();
    expect(range.units).toBe("");
  });
});

// =============================================================================
// getActionType - determines activation cost from type and text
// =============================================================================
describe("DDBMonsterFeature.prototype.getActionType", () => {
  it("detects 'as a bonus action'", () => {
    const mock = makeFeatureMock({ type: "action", strippedHtml: "The creature can use this as a bonus action." });
    expect(mock.getActionType()).toBe("bonus");
  });

  it("keeps the section's activation when the Bonus Action only ends the effect", () => {
    const ends = makeFeatureMock({ type: "action", strippedHtml: "One humanoid must succeed on a DC 13 Charisma saving throw or be possessed until the lurker ends it as a Bonus Action." });
    expect(ends.getActionType()).toBe("action");
    const leaves = makeFeatureMock({ type: "action", strippedHtml: "The target is controlled until the lurker leaves it as a Bonus Action." });
    expect(leaves.getActionType()).toBe("action");
    const dismisses = makeFeatureMock({ type: "action", strippedHtml: "The lurker summons 2d4 rats. They act as allies of the lurker until it dismisses them as a bonus action." });
    expect(dismisses.getActionType()).toBe("action");
    const reverts = makeFeatureMock({ type: "special", strippedHtml: "The lurker can magically polymorph into a toad, or back into its true form. It can revert to its true form as a bonus action." });
    expect(reverts.getActionType()).toBe("special");
  });

  it("keeps the section's activation for a follow-up Bonus Action", () => {
    const then = makeFeatureMock({ type: "action", strippedHtml: "Each ally within 30 feet gains a d4 to attack rolls. The lurker can then make one attack as a bonus action." });
    expect(then.getActionType()).toBe("action");
    const also = makeFeatureMock({ type: "action", strippedHtml: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) bludgeoning damage. If the attack hits, the lurker can also cast gust of wind as a bonus action." });
    expect(also.getActionType()).toBe("action");
    const standing = makeFeatureMock({ type: "special", strippedHtml: "The lurker has advantage on Wisdom (Perception) checks. The lurker can also make a tail attack as a bonus action on each of its turns." });
    expect(standing.getActionType()).toBe("bonus");
  });

  it("detects 'as a reaction'", () => {
    const mock = makeFeatureMock({ type: "action", strippedHtml: "The creature can use this as a reaction when hit." });
    expect(mock.getActionType()).toBe("reaction");
  });

  it("keeps the section's activation when the reaction is another creature's", () => {
    const hex = makeFeatureMock({ type: "action", strippedHtml: "The hexed creature takes a penalty. On its turn, the target can attack an ally as a reaction, ignoring the hex." });
    expect(hex.getActionType()).toBe("action");
    const orders = makeFeatureMock({ type: "action", strippedHtml: "The test sergeant barks at two soldiers. Each target can retreat or strike back as a reaction." });
    expect(orders.getActionType()).toBe("action");
    const shove = makeFeatureMock({ type: "action", strippedHtml: "Hit: the target is shoved 5 feet. If it lands next to a friend of the knight, that creature can make an attack against it as a reaction." });
    expect(shove.getActionType()).toBe("action");
    const rally = makeFeatureMock({ type: "action", strippedHtml: "The test chief allows each ally within 30 feet that can hear it to make one weapon attack as a reaction." });
    expect(rally.getActionType()).toBe("action");
    const nudge = makeFeatureMock({ type: "action", strippedHtml: "The test captain can let one allied creature make a melee attack as a reaction." });
    expect(nudge.getActionType()).toBe("action");
    const mounted = makeFeatureMock({ type: "special", strippedHtml: "When the test rider hits a target while mounted, the mount can make one melee attack against it as a reaction." });
    expect(mounted.getActionType()).toBe("special");
    const charge = makeFeatureMock({ type: "special", strippedHtml: "After a charge, the test knight can use a bonus action to command its mount to make one attack against the creature as a reaction." });
    expect(charge.getActionType()).toBe("bonus");
    for (const strippedHtml of [
      "The test warlord instructs one allied zombie within 30 feet to make one attack as a reaction.",
      "The test chief commands another ally, allowing it to make one weapon attack as a reaction.",
      "While the test duergar is mounted, the steeder can make a melee attack against the same target as a reaction.",
    ]) {
      expect(makeFeatureMock({ type: "action", strippedHtml }).getActionType()).toBe("action");
    }
  });

  it("leaves a turn-start mode choice with a save on another trigger as special", () => {
    const cloak = makeFeatureMock({ type: "special", strippedHtml: "At the start of each of its turns, the test swarm lord chooses whether this cloak is active. Each creature that starts its turn in the cloud makes a DC 12 Constitution saving throw." });
    expect(cloak.getActionType()).toBe("special");
    const mode = makeFeatureMock({ type: "special", strippedHtml: "At the start of each of her turns, she can choose the aura's effect. A creature that targets her makes a DC 12 Wisdom saving throw." });
    expect(mode.getActionType()).toBe("special");
    const toggle = makeFeatureMock({ type: "special", strippedHtml: "The test wyrm emits darkness. At the start of each of its turns, the wyrm chooses whether this aura is active." });
    expect(toggle.getActionType()).toBe("turnStart");
    const regrow = makeFeatureMock({ type: "special", strippedHtml: "The test troll regains 10 hit points at the start of its turn." });
    expect(regrow.getActionType()).toBe("turnStart");
  });

  it("makes a heal or damage at turn start that only happens in a place a special activation", () => {
    const forest = makeFeatureMock({ type: "special", strippedHtml: "While in a forest, the test vine regains 10 hp at the start of its turn if it has at least 1 hp." });
    expect(forest.getActionType()).toBe("special");
    const sun = makeFeatureMock({ type: "special", strippedHtml: "While in sunlight, the test count takes 20 radiant damage at the start of his turn." });
    expect(sun.getActionType()).toBe("special");
    const combat = makeFeatureMock({ type: "special", strippedHtml: "While in combat, at the start of each of its turns, the test rat regains 5 hit points." });
    expect(combat.getActionType()).toBe("turnStart");
    // hit points lost are not a roll the parser builds, so the reminder keeps its turn start
    const reminder = makeFeatureMock({ type: "special", strippedHtml: "While in an area of extreme heat, the test golem loses 1d6 hit points at the start of each of its turns." });
    expect(reminder.getActionType()).toBe("turnStart");
  });

  it("starts a trait's turn on his or her turn as on its turn", () => {
    const his = makeFeatureMock({ type: "special", strippedHtml: "The test knight regains 5 hit points at the start of his turn." });
    expect(his.getActionType()).toBe("turnStart");
    const their = makeFeatureMock({ type: "special", strippedHtml: "A grappled creature takes 3 damage at the start of each of their turns." });
    expect(their.getActionType()).toBe("special");
  });

  it("detects 'creature dies' as special", () => {
    const mock = makeFeatureMock({ type: "special", strippedHtml: "When the creature dies, it explodes in a burst of fire." });
    expect(mock.getActionType()).toBe("special");
  });

  it("keeps an action, bonus action or reaction with a kill rider on its section's activation", () => {
    for (const type of ["action", "bonus", "reaction"]) {
      const mock = makeFeatureMock({ type, strippedHtml: "The target's Strength score is reduced by 1d4. The target dies if this reduces its Strength to 0." });
      expect(mock.getActionType(), type).toBe(type);
    }
    const trees = makeFeatureMock({ type: "action", strippedHtml: "The tree remains animate for 1 day or until it dies; until the treant dies or is more than 120 feet from the tree." });
    expect(trees.getActionType()).toBe("action");
  });

  it("detects 'as an action'", () => {
    const mock = makeFeatureMock({ type: "bonus", strippedHtml: "The creature can use this as an action." });
    expect(mock.getActionType()).toBe("action");
  });

  it("keeps a reaction when its 'as an action' is another creature's", () => {
    const mock = makeFeatureMock({ type: "reaction", strippedHtml: "When a creature hits it, the weapon sticks fast until the creature pulls it free as an action." });
    expect(mock.getActionType()).toBe("reaction");
  });

  it("defaults to type when no text match", () => {
    const mock = makeFeatureMock({ type: "action", strippedHtml: "The creature makes two melee attacks." });
    expect(mock.getActionType()).toBe("action");
  });

  it("lair type overrides text match", () => {
    const mock = makeFeatureMock({ type: "lair", strippedHtml: "as a bonus action" });
    expect(mock.getActionType()).toBe("lair");
  });

  it("mythic type overrides", () => {
    const mock = makeFeatureMock({ type: "mythic", strippedHtml: "something happens" });
    expect(mock.getActionType()).toBe("mythic");
  });

  it("legendary type overrides", () => {
    const mock = makeFeatureMock({ type: "legendary", strippedHtml: "as a reaction" });
    expect(mock.getActionType()).toBe("legendary");
  });
});

// =============================================================================
// getTarget - template and creature targeting extraction
// =============================================================================
describe("DDBMonsterFeature.prototype.getTarget", () => {
  it("parses '60-foot cone'", () => {
    const mock = makeFeatureMock({ strippedHtml: "The dragon exhales fire in a 60-foot cone." });
    const target = mock.getTarget();
    expect(target.template.type).toBe("cone");
    expect(target.template.size).toBe("60");
    expect(target.template.units).toBe("ft");
  });

  it("reads an area that reaches only enemies as enemy targets", () => {
    const target = makeFeatureMock({ strippedHtml: "Wisdom Saving Throw: DC 15, each enemy in a 60-foot Emanation originating from the test lion. Failure: The target has the Frightened condition." }).getTarget();
    expect([target.template.type, target.affects.type]).toEqual(["radius", "enemy"]);
  });

  it("keeps creatures when the area names creatures as well as enemies", () => {
    const target = makeFeatureMock({ strippedHtml: "Each creature in a 20-foot-radius Sphere takes 7 (2d6) fire damage, and each enemy in it has the Prone condition." }).getTarget();
    expect(target.affects.type).not.toBe("enemy");
  });

  it("parses '90-foot line'", () => {
    const mock = makeFeatureMock({ strippedHtml: "The creature emits a 90-foot line that is 10 feet wide." });
    const target = mock.getTarget();
    expect(target.template.type).toBe("line");
    expect(target.template.size).toBe("90");
    expect(target.template.width).toBe("10");
  });

  it("parses the 2024 '90-foot-long, 5-foot-wide Line' wording with its width", () => {
    const mock = makeFeatureMock({ strippedHtml: "Dexterity Saving Throw: DC 19, each creature in a 90-foot-long, 5-foot-wide Line. Failure: 60 (11d10) Lightning damage." });
    const target = mock.getTarget();
    expect(target.template.type).toBe("line");
    expect(target.template.size).toBe("90");
    expect(target.template.width).toBe("5");
  });

  it("parses a '40-foot long, 5-foot wide Line' written with spaces", () => {
    const target = makeFeatureMock({ strippedHtml: "Dexterity Saving Throw: DC 12, each creature in a 40-foot long, 5-foot wide Line. Failure: 7 (2d6) Lightning damage." }).getTarget();
    expect([target.template.type, target.template.size, target.template.width]).toEqual(["line", "40", "5"]);
  });

  it("reads a hyphenation broken by a space ('a 15- foot cone')", () => {
    const target = makeFeatureMock({ strippedHtml: "The test imp exhales a 15- foot cone of steam." }).getTarget();
    expect([target.template.type, target.template.size]).toEqual(["cone", "15"]);
  });

  it.each([
    ["in a line 15 feet long and 5 feet wide", "15", "5"],
    ["in a line that is 30 feet long and 10 feet wide", "30", "10"],
  ])("reads the 2014 '%s' wording with its width", (wording, size, width) => {
    const target = makeFeatureMock({ strippedHtml: `The test lizard spits acid ${wording}. Each creature in that line must make a DC 12 Dexterity saving throw.` }).getTarget();
    expect([target.template.type, target.template.size, target.template.width]).toEqual(["line", size, width]);
  });

  it.each([
    ["A 30-foot-radius, 40-foot-high cylinder of light appears at a point the idol can see within 60 feet of it.", "30", "40"],
    ["The test djinn forms a 5-foot-radius, 30-foot-tall cylinder of wind on a point within 120 feet of it.", "5", "30"],
    ["A 20-foot-high, 10-foot-radius cylinder of flame rises from a point within 90 feet of the test imp.", "10", "20"],
    ["Each creature in a 15-foot-radius cylinder centered on a point within 60 feet of it must make a DC 12 Dexterity saving throw.", "15", ""],
    ["Hail falls in a 10-foot radius, 60-foot-high Cylinder centered on a point within 90 feet of the test giant.", "10", "60"],
    ["Sleet falls in a 10-footradius, 30-foothigh cylinder centered on a point within 90 feet of the test giant.", "10", "30"],
    ["The test genie conjures a cylinder that is 30 feet tall with a 5-foot radius on a point within 60 feet of it.", "5", "30"],
  ])("reads a named cylinder ('%s') over the range it is placed within", (text, size, height) => {
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect([target.template.type, target.template.size, target.template.height]).toEqual(["cylinder", size, height]);
  });

  it.each([
    "The test dragon raises a 5-foot-radius, 20-foot-high cylinder with AC 17 and 30 hit points within 60 feet of it. Each creature within 10 feet of the dragon must make a DC 15 Dexterity saving throw.",
    "The test ooze raises two 5-foot-radius, 20-foot-high cylinders of sludge within 60 feet of it.",
  ])("does not read an object's cylinder or several cylinders as the area: %s", (text) => {
    expect(makeFeatureMock({ strippedHtml: text }).getTarget().template.type).not.toBe("cylinder");
  });

  it("reads 'Each non-undead creature within 20 feet of <Name>' as an emanation", () => {
    const target = makeFeatureMock({ strippedHtml: "Each non-undead creature within 20 feet of Testra must make a DC 18 Constitution saving throw, taking 21 (6d6) necrotic damage on a failed save." }).getTarget();
    expect([target.template.type, target.template.size]).toEqual(["radius", "20"]);
  });

  it("reads an area placed at a point as a sphere, not the range it is placed within", () => {
    const point = makeFeatureMock({ strippedHtml: "The giant hurls a bolt at a point it can see within 500 feet of it. Each creature within 10 feet of that point must make a DC 17 Dexterity saving throw." });
    expect([point.getTarget().template.type, point.getTarget().template.size]).toEqual(["sphere", "10"]);
    const left = makeFeatureMock({ strippedHtml: "The beast teleports up to 60 feet. Each creature within 10 feet of the space it left must succeed on a DC 15 Constitution saving throw." });
    expect([left.getTarget().template.type, left.getTarget().template.size]).toEqual(["sphere", "10"]);
    const geyser = makeFeatureMock({ strippedHtml: "Magma erupts from a point on the ground it can see, creating a 20-foot-high, 5-foot-radius geyser." });
    expect([geyser.getTarget().template.type, geyser.getTarget().template.size]).toEqual(["cylinder", "5"]);
    const around = makeFeatureMock({ strippedHtml: "Each creature within 10 feet of it must succeed on a DC 15 Constitution saving throw." });
    expect(around.getTarget().template.type).toBe("radius");
  });

  it("reads the distance to a chosen target as a range, not an area, with the number chosen", () => {
    const one = makeFeatureMock({ strippedHtml: "The lurker targets one humanoid it can see within 30 feet of it. The target must succeed on a DC 14 Wisdom saving throw or have the Charmed condition." });
    expect(one.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
    const two = makeFeatureMock({ strippedHtml: "The lurker targets one or two creatures that it can see within 60 feet of it. Each target must succeed on a DC 15 Wisdom saving throw." });
    expect(two.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "2" } });
    const save2024 = makeFeatureMock({ strippedHtml: "Charisma Saving Throw: DC 13, one Humanoid the lurker can see within 5 feet. Failure: The target has the Incapacitated condition. When this ends, the lurker reappears within 5 feet of the body." });
    expect(save2024.getTarget()).toMatchObject({ template: { type: "" }, affects: { count: "1" } });
    const many = makeFeatureMock({ strippedHtml: "The lurker targets one or more creatures within 60 feet of it. Each target must succeed on a DC 15 Constitution saving throw." });
    expect(many.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "" } });
    const touch = makeFeatureMock({ strippedHtml: "The lurker touches one willing creature within 5 feet of it. The target regains 10 hit points." });
    expect(touch.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
    const sized = makeFeatureMock({ strippedHtml: "The lurker targets one Medium or smaller creature it can see within 10 feet of it. The target must succeed on a DC 14 Strength saving throw." });
    expect(sized.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
    const chooses = makeFeatureMock({ strippedHtml: "The lurker chooses one humanoid it can see within 150 feet of it. The target must succeed on a DC 12 Wisdom saving throw." });
    expect(chooses.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
    const options = makeFeatureMock({ strippedHtml: "The lurker chooses one of the following effects. Each creature within 20 feet of it must succeed on a DC 12 Wisdom saving throw." });
    expect([options.getTarget().template.type, options.getTarget().template.size]).toEqual(["radius", "20"]);
    const three = makeFeatureMock({ strippedHtml: "The lurker targets up to three creatures it can see within 60 feet of it. Each target must succeed on a DC 15 Wisdom saving throw." });
    expect(three.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "3" } });
  });

  it("lets a healing save target the creatures it chooses", () => {
    const mock = makeFeatureMock({ healingAction: true, strippedHtml: "The lurker targets up to three creatures it can see within 60 feet of itself. Each target must make a DC 19 Constitution saving throw, taking 26 (4d12) necrotic damage on a failed save. The lurker then regains 30 hit points." });
    expect(mock.getTarget().affects).toMatchObject({ type: "creature", count: "3" });
  });

  it.each([
    "The test angel touches another creature. The target magically regains 9 (2d8) hit points.",
    "With a brush of its wing, the test angel touches another creature within 5 feet of it, which regains 12 hit points.",
  ])("heals the one creature a touch chooses, with no area: %s", (text) => {
    const target = makeFeatureMock({ healingAction: true, strippedHtml: text }).getTarget();
    expect(target).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
  });

  it.each([
    ["three bolts", "The test squid creates three bolts, each of which can strike a target the test squid can see within 90 feet of it. A target must make a DC 15 Dexterity saving throw."],
    ["a redirected spell", "When a spell attack misses the test golem, the golem bounces the spell onto another creature within 60 feet of it."],
    ["shed light", "The test frog fires two beams, each beam targeting a creature the frog can see within 90 feet of it. A struck target takes 7 (2d6) radiant damage and sheds dim light in a 5-foot radius until the end of its next turn."],
  ])("reads no area from %s placed within a range", (_label, text) => {
    expect(makeFeatureMock({ strippedHtml: text }).getTarget().template.type).toBe("");
  });

  it.each([
    ["an ally", "When an ally the test hound can see within 20 feet of it falls unconscious, the hound howls and takes the Dash action."],
    ["one humanoid that the fiend can see", "One humanoid that the test fiend can see within 30 feet of it must succeed on a DC 15 Wisdom saving throw or be charmed for 1 day."],
  ])("reads no area from %s within a range", (_label, text) => {
    expect(makeFeatureMock({ strippedHtml: text }).getTarget().template.type).toBe("");
  });

  it("reads the area named after a point chosen within a range", () => {
    const target = makeFeatureMock({ strippedHtml: "The test geyser picks a spot the test geyser can see within 90 feet of it, and steam bursts up there. Each creature in a 15-foot sphere centered on that spot must succeed on a DC 11 Constitution saving throw or be blinded." }).getTarget();
    expect([target.template.type, target.template.size]).toEqual(["sphere", "15"]);
  });

  it("heals the ally a heal names within a range, not the monster", () => {
    const text = "The test lantern sends a warm glow to one ally the lantern can see within 40 feet of it, and that ally regains 7 (2d6) hit points.";
    const target = makeFeatureMock({ healingAction: true, strippedHtml: text }).getTarget();
    expect(target).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
  });

  it("keeps the area around everyone after a range target", () => {
    const text = "The test vine hurls the creatures it is holding to a space the vine can see within 10 feet of it. Each creature within 10 feet of the vine, other than those it hurled, must succeed on a DC 13 Dexterity saving throw or be knocked prone.";
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect([target.template.type, target.template.size]).toEqual(["radius", "10"]);
    expect(target.affects.count).toBe("");
  });

  it("reads no target from the creature of a trigger", () => {
    const text = "When an ally the test guard can see within 30 feet of it is hit by an attack, the attacker must succeed on a DC 13 Wisdom saving throw or be frightened.";
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect(target.affects.count).not.toBe("1");
  });

  it.each([
    "When an ally the test herald can see within 30 feet of it is hit by an attack, the herald wraps that ally in mist, and it gains 5 temporary hit points.",
    "When another creature the test ward can see within 10 feet of it takes damage, that damage is reduced by 4.",
  ])("targets the creature of a trigger the feature acts on: %s", (text) => {
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect(target.affects).toMatchObject({ type: "creature", count: "1" });
  });

  it("gives no count of one to a target per bolt", () => {
    const text = "The test cloud makes two bolts, each of which can strike a target the cloud can see within 60 feet of it. A target must make a DC 12 Dexterity saving throw.";
    expect(makeFeatureMock({ strippedHtml: text }).getTarget().affects.count).not.toBe("1");
  });

  it.each([
    "Any creature the test sentinel can see within 30 feet of it must succeed on a DC 13 Wisdom saving throw.",
    "Creatures the test sentinel can see within 30 feet of it must succeed on a DC 13 Wisdom saving throw.",
  ])("keeps the area of everyone a quantifier names: %s", (text) => {
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect([target.template.type, target.template.size]).toEqual(["radius", "30"]);
  });

  it("carries a counted range target's count", () => {
    const text = "The test brazier picks up to three creatures the brazier can see within 60 feet of it and showers them with sparks. Each target must make a DC 13 Dexterity saving throw.";
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect(target.affects).toMatchObject({ type: "creature", count: "3" });
  });

  it.each([
    ["each beam targeting a creature the test frog can see ", true],
    ["an ally the test gnoll can see ", true],
    ["One Humanoid that the test fiend can see ", true],
    ["All hostile creatures the test sentinel can see ", false],
    ["Each creature of its choice that the test dragon can see ", false],
  ])("reads '%s' as a range target: %s", (before, expected) => {
    expect(DDBMonsterFeature.isRangeTargetBefore(before)).toBe(expected);
  });

  it("keeps the area of every creature seen within a distance", () => {
    const target = makeFeatureMock({ strippedHtml: "All hostile creatures the test sentinel can see within 30 feet of it must make a DC 13 Wisdom saving throw." }).getTarget();
    expect([target.template.type, target.template.size]).toEqual(["radius", "30"]);
  });

  it("keeps 'another' when the only later choice is a menu", () => {
    expect(DDBMonsterFeature.chosenTargets("The test healer touches another creature, which regains 8 hit points. The healer then chooses one of the following songs.")).toEqual({ count: "1", creature: true });
  });

  it("keeps 'another' when the only later choice is not a creature", () => {
    expect(DDBMonsterFeature.chosenTargets("The test priest touches another creature, which regains 8 hit points, then targets one object within 30 feet of it.")).toEqual({ count: "1", creature: true });
  });

  it("reads 'targeting up to N creatures' as a chosen count, but not 'targeting one to three'", () => {
    expect(DDBMonsterFeature.chosenTargets("The test bard recites a verse while targeting up to four creatures within 30 feet of it that it can see.")).toEqual({ count: "4", creature: true });
    expect(DDBMonsterFeature.chosenTargets("The test eye shoots two rays at random, targeting one to three creatures it can see within 60 feet of it.")).toBeNull();
  });

  it("lets a counted choice outweigh 'another' in a trigger", () => {
    expect(DDBMonsterFeature.chosenTargets("When an enemy targets another creature, the test guardian chooses two creatures within 30 feet.")?.count).toBe("2");
  });

  it("does not read the noun 'target' as a chosen target", () => {
    const mock = makeFeatureMock({ strippedHtml: "If the lurker hits the target three times in one turn, the target bursts. Creatures within 30 feet of it take 7 (2d6) acid damage." });
    expect([mock.getTarget().template.type, mock.getTarget().template.size]).toEqual(["radius", "30"]);
  });

  it("reads a 2014 attack's 'one target' as a single target, not a placement area", () => {
    const placed = makeFeatureMock({ meleeAttack: true, strippedHtml: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) slashing damage, and the lurker can teleport to an unoccupied space within 5 feet of the target." });
    expect(placed.getTarget()).toMatchObject({ template: { type: "" }, affects: { type: "creatureOrObject", count: "1" } });
    const other = makeFeatureMock({ rangedAttack: true, strippedHtml: "Ranged Weapon Attack: +4 to hit, range 80/320 ft., one target. Hit: 6 (1d8 + 2) piercing damage, and another target within 10 feet of the first takes 3 (1d6) cold damage." });
    expect(other.getTarget().template.type).toBe("");
  });

  it("keeps the splash area of 'all other enemies within' a 2014 attack's one target", () => {
    const all = makeFeatureMock({ meleeAttack: true, strippedHtml: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) bludgeoning damage. All other enemies within 5 feet of the target take 3 thunder damage." });
    expect([all.getTarget().template.type, all.getTarget().template.size]).toEqual(["radius", "5"]);
    // an ally's position and a swallowed creature's landing space are not the attack's area
    const ally = makeFeatureMock({ meleeAttack: true, strippedHtml: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) piercing damage. If at least one of the lurker's allies is within 5 feet of the target, the lurker can push the target 5 feet." });
    expect(ally.getTarget().template.type).toBe("");
    const swallowed = makeFeatureMock({ meleeAttack: true, strippedHtml: "Melee Weapon Attack: +9 to hit, reach 10 ft., one target. Hit: 12 (2d6 + 5) piercing damage. If the lurker dies, it releases all swallowed creatures, which fall prone in a space within 10 feet of it." });
    expect(swallowed.getTarget().template.type).toBe("");
  });

  it("keeps the splash area around a 2014 attack's one target", () => {
    const creatures = makeFeatureMock({ meleeAttack: true, strippedHtml: "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) bludgeoning damage. Creatures within 5 feet of the target take 2 thunder damage." });
    expect([creatures.getTarget().template.type, creatures.getTarget().template.size]).toEqual(["radius", "5"]);
    const each = makeFeatureMock({ meleeAttack: true, strippedHtml: "Melee Weapon Attack: +4 to hit, reach 15 ft., one target. Hit: 6 (1d8 + 2) bludgeoning damage. Each enemy within 5 feet of the target must succeed on a DC 13 Dexterity saving throw or take 4 (1d8) bludgeoning damage." });
    expect([each.getTarget().template.type, each.getTarget().template.size]).toEqual(["radius", "5"]);
  });

  it("keeps an area when the chosen target is in another sentence", () => {
    const mock = makeFeatureMock({ strippedHtml: "Burst Totem. The lurker causes its totem to burst. All creatures within 30 feet of it must make a DC 15 Dexterity saving throw. Recall Totem. The lurker targets one totem it can see within 120 feet and pulls it back." });
    expect([mock.getTarget().template.type, mock.getTarget().template.size]).toEqual(["radius", "30"]);
  });

  it("reads a line spanned between two surfaces with its width and length", () => {
    const mock = makeFeatureMock({ strippedHtml: "Lightning arcs, forming a 5-foot-wide line between two solid surfaces. They must be within 120 feet of the wyrm and 120 feet of each other. Each creature in that line must succeed on a DC 15 Dexterity saving throw." });
    const { template } = mock.getTarget();
    expect([template.type, template.size, template.width]).toEqual(["line", "120", "5"]);
  });

  it("reads 'in a 20-foot square' as a square", () => {
    const mock = makeFeatureMock({ strippedHtml: "Bony hands rise from the ground in a 20-foot square it can see. Each creature in that area must succeed on a DC 23 Strength saving throw or be restrained." });
    expect([mock.getTarget().template.type, mock.getTarget().template.size]).toEqual(["square", "20"]);
  });

  it.each([
    ["A 20-foot square of humming light appears on the ground centered on that point. Each foe in that area is slowed.", "20"],
    ["A 30-foot-square area of ground within 90 feet of the wisp turns to glass.", "30"],
  ])("reads a placed square: %s", (text, size) => {
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect([target.template.type, target.template.size]).toEqual(["square", size]);
  });

  it.each([
    "The gremlin tosses a jar into a 5-foot-square space within 20 feet of it, and it shatters.",
    "Each 5-foot square of the moss has AC 5 and 1 hit point.",
  ])("does not read one square as an area: %s", (text) => {
    expect(makeFeatureMock({ strippedHtml: text }).getTarget().template.type).not.toBe("square");
  });

  it("tolerates DDB's broken '5-foot- wide' hyphenation", () => {
    const mock = makeFeatureMock({ strippedHtml: "each creature in a 90-foot-long, 5-foot- wide Line. Failure: 66 (12d10) Lightning damage." });
    const target = mock.getTarget();
    expect(target.template.type).toBe("line");
    expect(target.template.size).toBe("90");
    expect(target.template.width).toBe("5");
  });

  it("parses '10-foot cube'", () => {
    const mock = makeFeatureMock({ strippedHtml: "A 10-foot cube of acid fills the area." });
    const target = mock.getTarget();
    expect(target.template.type).toBe("cube");
    expect(target.template.size).toBe("10");
  });

  it("parses '20-foot-radius sphere'", () => {
    const mock = makeFeatureMock({ strippedHtml: "Each creature in a 20-foot-radius sphere centered on the point." });
    const target = mock.getTarget();
    expect(target.template.type).toBe("sphere");
    expect(target.template.size).toBe("20");
  });

  it("parses 'one creature' target", () => {
    const mock = makeFeatureMock({ strippedHtml: "one creature within 60 feet must succeed on a saving throw." });
    const target = mock.getTarget();
    expect(target.affects.type).toBe("creature");
    expect(target.affects.count).toBe("1");
  });

  it("parses 'each creature' (no specific count)", () => {
    const mock = makeFeatureMock({ strippedHtml: "Each creature within 30 feet of the point must make a save." });
    const target = mock.getTarget();
    expect(target.affects.type).toBe("creature");
    expect(target.affects.count).toBe("");
  });

  it("melee attack defaults to 1 creature", () => {
    const mock = makeFeatureMock({
      strippedHtml: "Hit: 10 (2d6 + 3) slashing damage.",
      meleeAttack: true,
    });
    const target = mock.getTarget();
    expect(target.affects.type).toBe("creature");
    expect(target.affects.count).toBe("1");
  });

  // an eye ray table: the Disintegration Ray destroys "a 10-foot cube of it" (an object),
  // and the intro aims "at a target it can see within 120 feet of it" - neither is an area
  it("does not read the portion of an object a ray disintegrates as a cube", () => {
    const mock2024 = makeFeatureMock({
      strippedHtml: "If the target is a nonmagical object or a creation of magical force, a 10-foot Cube of it disintegrates into dust.",
    });
    expect(mock2024.getTarget().template.type).toBe("");
    const mock2014 = makeFeatureMock({
      strippedHtml: "If the target is a Huge or larger object or creation of magical force, this ray disintegrates a 10-foot cube of it.",
    });
    expect(mock2014.getTarget().template.type).toBe("");
  });

  it("does not read a range to an object as a radius or the portion destroyed as a cube", () => {
    const mock = makeFeatureMock({
      strippedHtml: "The rust monster corrodes a nonmagical ferrous metal object it can see within 5 feet of it."
        + " If the object isn't being worn or carried, the touch destroys a 1-foot cube of it.",
    });
    expect(mock.getTarget().template.type).toBe("");
  });

  it("does not read 'a target it can see within N feet of it' as a radius", () => {
    const mock = makeFeatureMock({
      strippedHtml: "The death tyrant randomly shoots one of the following magical rays at a target it can see within 120 feet of itself.",
    });
    const target = mock.getTarget();
    expect(target.template.type).toBe("");
    expect(target.template.size).toBe("");
  });

  // the 2024 aboleth's Dominate Mind targets one creature; the later "under its control while
  // within 60 feet of it" is a leash, not an area
  it("does not give a single-target ability a radius from a loose 'while within N feet of it'", () => {
    const mock = makeFeatureMock({
      strippedHtml: "Wisdom Saving Throw: DC 16, one creature the aboleth can see within 30 feet."
        + " Failure: The target is charmed by the aboleth for 1 minute. While Charmed, the target acts"
        + " as an ally to the aboleth and is under its control while within 60 feet of it.",
    });
    const target = mock.getTarget();
    expect(target.template.type).toBe("");
    expect(target.template.size).toBe("");
    expect(target.affects.count).toBe("1");
    expect(target.affects.type).toBe("creature");
  });

  it("keeps the emanation radius for 'each creature within N feet of it'", () => {
    const mock = makeFeatureMock({
      strippedHtml: "Each creature within 20 feet of it must make a DC 15 Constitution saving throw.",
    });
    const target = mock.getTarget();
    expect(target.template.type).toBe("radius");
    expect(target.template.size).toBe("20");
    expect(target.affects.count).toBe("");
  });

  it.each([
    ["an Emanation followed by 'originating'", "Wisdom Saving Throw: DC 19, each of the titan’s enemies in a 100-foot Emanation originating from the titan. Failure: The target has the Charmed condition. While Charmed, the creature must attack.", "100"],
    ["'each creature within N feet that ...'", "Constitution Saving Throw: DC 13, each creature within 30 feet that can hear the wail. Failure: 10 (3d6) Psychic damage.", "30"],
    ["'each creature of X's choice within N feet of him'", "Each creature of Baphomet’s choice within 120 feet of him and aware of him must succeed on a DC 18 Wisdom saving throw or become frightened for 1 minute.", "120"],
    ["a save line's own Emanation", "Wisdom Saving Throw: DC 12, 15-foot Emanation. Failure: The target has the Charmed condition.", "15"],
    ["an emitted Emanation", "The hive emits a 10-foot Emanation of buzzing insects. A creature that starts its turn in the Emanation takes 10 (3d6) Necrotic damage.", "10"],
  ])("reads a radius from %s", (_label, text, size) => {
    const target = makeFeatureMock({ strippedHtml: text }).getTarget();
    expect(target.template.type).toBe("radius");
    expect(target.template.size).toBe(size);
  });

  it("keeps a single target's later aura emanation off the ability, and reads a radius Sphere as a sphere", () => {
    const flumph = makeFeatureMock({ strippedHtml: "Dexterity Saving Throw: DC 10, one creature the flumph can see within 15 feet. Failure: The target is coated in liquid. Other creatures have the Poisoned condition while in a 5-foot Emanation originating from the coated target." }).getTarget();
    expect(flumph.template.type).toBe("");
    const cube = makeFeatureMock({ strippedHtml: "Dexterity Saving Throw: DC 12, each creature within 5 feet of the cube. Failure: 10 (3d6) Acid damage." }).getTarget();
    expect(cube.template.type).toBe("radius");
    const nerveGas = makeFeatureMock({ strippedHtml: "The alienist creates a 10-foot radius Sphere of fog centered on a point it can see within 60 feet." }).getTarget();
    expect(nerveGas.template.type).toBe("sphere");
    expect(nerveGas.template.size).toBe("10");
    const around = makeFeatureMock({ strippedHtml: "Dexterity Saving Throw: DC 16, all creatures in a 10-foot radius Sphere around the sea lindwurm. Failure: 9 (2d8) Bludgeoning damage." }).getTarget();
    expect(around.template.type).toBe("radius");
  });

  it("leaves 'each creature within N feet of a point' to the point reader", () => {
    const target = makeFeatureMock({ strippedHtml: "Each creature within 10 feet of a point the dragon can see within 120 feet must make a DC 15 Dexterity saving throw." }).getTarget();
    expect(target.template.type).toBe("sphere");
  });

  it("keeps a named shape on a single-target ability", () => {
    const mock = makeFeatureMock({
      strippedHtml: "One creature in a 30-foot cone must succeed on a DC 13 Wisdom saving throw.",
    });
    const target = mock.getTarget();
    expect(target.template.type).toBe("cone");
    expect(target.template.size).toBe("30");
  });

  it("reads a sentence-initial 'One creature' / 'A creature' as a single target", () => {
    const one = makeFeatureMock({ strippedHtml: "One creature within 30 feet of it must succeed on a DC 13 Wisdom saving throw." });
    expect(one.getTarget().affects.count).toBe("1");
    expect(one.getTarget().template.type).toBe("");
    const a = makeFeatureMock({ strippedHtml: "A creature also takes 35 (10d6) fire damage from hitting it with a melee attack while within 10 feet of it." });
    expect(a.getTarget().affects.count).toBe("1");
    expect(a.getTarget().template.type).toBe("");
  });

  it("reads a section's text instead of the feature's when given one", () => {
    const charmRay = "Charm Ray. The targeted creature must succeed on a DC 17 Wisdom saving throw or be charmed"
      + " by the tyrant for 1 hour, or until the beholder harms the creature.";
    const mock = makeFeatureMock({
      strippedHtml: `The dragon exhales fire in a 60-foot cone. ${charmRay}`,
    });
    const target = mock.getTarget({ text: charmRay });
    expect(target.template.type).toBe("");
    expect(target.affects.type).toBe("creature");
    expect(target.affects.count).toBe("1");
  });

  it("leaves the feature range alone when a section's area is centred on the monster", () => {
    const mock = makeFeatureMock({ strippedHtml: "irrelevant" });
    const text = "Each creature within 30 feet of you must make a DC 15 Constitution saving throw.";

    expect(mock.getTarget({ text, mutateRange: false }).template.type).toBe("radius");
    expect(mock.actionData.range.units).toBe("");
    // the feature-level read still rewrites it, as before
    expect(mock.getTarget({ text }).template.type).toBe("radius");
    expect(mock.actionData.range.units).toBe("self");
  });
});


describe("DDBMonsterFeature.prototype._linkActivityDescriptions", () => {
  it("reference-links every activity description", async () => {
    // enrichers that carve a feature into per-activity chunks (Eye Rays) set raw DDB html,
    // which needs the same anchor/damage-roll linking the feature description gets
    const mock = makeFeatureMock({
      data: {
        system: {
          activities: {
            charm: { description: { value: "Charm rules." } },
            death: { description: { value: "Death rules." } },
          },
        },
      },
      ddbMonster: { npc: { name: "Beholder" } },
    });

    await mock._linkActivityDescriptions();

    expect(mock.data.system.activities.charm.description.value).toBe("linked(Charm rules.)");
    expect(mock.data.system.activities.death.description.value).toBe("linked(Death rules.)");
  });

  it("leaves activities without their own description alone", async () => {
    const mock = makeFeatureMock({
      data: {
        system: {
          activities: {
            roll: { description: { chatFlavor: "Choose Ray" } },
            blank: { description: { value: "  " } },
          },
        },
      },
      ddbMonster: { npc: { name: "Beholder" } },
    });

    await mock._linkActivityDescriptions();

    expect(mock.data.system.activities.roll.description.value).toBeUndefined();
    expect(mock.data.system.activities.blank.description.value).toBe("  ");
  });
});

// =============================================================================
// getOtherCastSpells - spells cast by non-Spellcasting features
// =============================================================================
describe("DDBMonsterFeature.prototype.getOtherCastSpells", () => {
  function makeCastMock(strippedHtml: string, usesMax = "", monsterName = "Monster") {
    return makeFeatureMock({
      strippedHtml,
      name: "Feature",
      ddbMonster: { name: monsterName },
      data: { system: { uses: { max: usesMax } } },
    });
  }

  it("does not glue a cast count onto the last spell in a list", () => {
    const mock = makeCastMock(
      "The archmage casts Fireball, Ice Storm, or Lightning Bolt twice in any combination, using the same spellcasting ability as Spellcasting.",
      "1",
    );
    const spells = mock.getOtherCastSpells();
    expect(spells.map((s: any) => s.name)).toEqual(["Fireball", "Ice Storm", "Lightning Bolt"]);
    expect(spells.every((s: any) => s.consumeType === "itemUses")).toBe(true);
    expect(spells.every((s: any) => !s.ability)).toBe(true);
  });

  it("reads a 2014 slot-free cast with the spell named in lower case", () => {
    const mock = makeCastMock("The test hunter casts the command spell, without expending a spell slot. Beasts have disadvantage on the saving throw.");
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).toEqual(["command"]);
  });

  it("names no spell from 'casts the same spell, without expending a spell slot'", () => {
    const mock = makeCastMock("When the test mage is hit, it casts the same spell, without expending a spell slot.");
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).not.toContain("same");
  });

  it("reads a named caster's cast after a clause, with the target after the spell", () => {
    const mock = makeCastMock("Zorvath asks a creature it can see within 30 feet a question and casts Fireball targeting the creature, requiring no Material components and using Charisma as the spellcasting ability (DC 14).", "1", "Zorvath the Test");
    expect(mock.getOtherCastSpells()).toMatchObject([{ name: "Fireball", ability: "Charisma", consumeType: "itemUses" }]);
  });

  it("reads a named caster's use of Spellcasting", () => {
    const mock = makeCastMock("Zorvath uses Spellcasting to cast Ray of Sickness (level 4 version). He can't take this action again until the start of his next turn.", "", "Zorvath the Test (Variant)");
    expect(mock.getOtherCastSpells()).toMatchObject([{ name: "Ray of Sickness", level: "4" }]);
  });

  it("reads a named Multiattack's Spellcasting use and drops 'if available'", () => {
    const mock = makeCastMock("Zorvath makes two attacks and uses Spellcasting to cast Blight if available or Fear.", "", "Zorvath the Test (Variant)");
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).toEqual(["Blight", "Fear"]);
  });

  it("reads a named Multiattack's ', then uses Spellcasting' and skips a spell it does not name", () => {
    expect(makeCastMock("Zorvath makes two attacks, then uses Spellcasting to cast Fear.", "", "Zorvath the Test (Variant)").getOtherCastSpells().map((s: any) => s.name)).toEqual(["Fear"]);
    expect(makeCastMock("Zorvath uses Spellcasting to cast an at-will spell.", "", "Zorvath the Test (Variant)").getOtherCastSpells()).toEqual([]);
  });

  it("reads a named self-cast through Spellcasting without the pronoun in the name", () => {
    const mock = makeCastMock("Zorvath uses Spellcasting to cast Invisibility on himself.", "", "Zorvath the Test (Variant)");
    expect(mock.getOtherCastSpells()).toMatchObject([{ name: "Invisibility", extra: "on itself" }]);
  });

  it("does not read a reaction trigger's cast or another creature's as the caster's", () => {
    expect(makeCastMock("Trigger: Zorvath's ally uses Spellcasting to cast Fireball. Response: Zorvath moves 10 feet.", "", "Zorvath the Test (Variant)").getOtherCastSpells()).toEqual([]);
    expect(makeCastMock("Each ally uses Spellcasting to cast Haste.", "", "Zorvath the Test (Variant)").getOtherCastSpells()).toEqual([]);
    expect(makeCastMock("Zorvath watches as Nyssa uses Spellcasting to cast Fireball.", "", "Zorvath the Test (Variant)").getOtherCastSpells()).toEqual([]);
    expect(makeCastMock("Trigger: The ally uses Spellcasting to cast Fireball. Response: The test mage moves 10 feet.").getOtherCastSpells()).toEqual([]);
  });

  it("reads DDB's 'cast' without the s, but never a modal's 'can cast'", () => {
    expect(makeCastMock("Zorvath cast Blur or Shield, using the same spellcasting ability as Spellcasting.", "", "Zorvath the Test").getOtherCastSpells().map((s: any) => s.name)).toEqual(["Blur", "Shield"]);
    expect(makeCastMock("The test mage can cast Blur, using the same spellcasting ability as Spellcasting.").getOtherCastSpells()).toEqual([]);
  });

  it("ends a Spellcasting cast's spell list at ', and if' the target fails its save", () => {
    expect(makeCastMock("Zorvath uses Spellcasting to cast Slow, and if the target fails its saving throw, it also has the Blinded condition.", "", "Zorvath the Test").getOtherCastSpells().map((s: any) => s.name)).toEqual(["Slow"]);
  });

  it("reads a reaction's own cast after its trigger", () => {
    expect(makeCastMock("Trigger: The ally uses Spellcasting to cast Fireball. Response: Zorvath uses Spellcasting to cast Shield.", "", "Zorvath the Test").getOtherCastSpells().map((s: any) => s.name)).toEqual(["Shield"]);
    expect(makeCastMock("Trigger: An enemy hits the test mage. Response\u2014The test mage uses Spellcasting to cast Shield.").getOtherCastSpells().map((s: any) => s.name)).toEqual(["Shield"]);
  });

  it("reads the full name or a run of name words, never a bare title or another's Multiattack cast", () => {
    const named = (text: string, name: string) => makeCastMock(text, "", name).getOtherCastSpells().map((s: any) => s.name);
    expect(named("Zorvath Harrow uses Spellcasting to cast Fear.", "Zorvath Harrow (Test Form)")).toEqual(["Fear"]);
    expect(named("Ox uses Spellcasting to cast Fear.", "Ox")).toEqual(["Fear"]);
    expect(named("A stranger called Prince arrives. Prince uses Spellcasting to cast Fireball.", "Prince Zorvath")).toEqual([]);
    expect(named("Zorvath makes two attacks, then Nyssa makes one attack and uses Spellcasting to cast Fireball.", "Zorvath")).toEqual([]);
  });

  it("drops a trigger up to a 2024 save response, and keeps a spell named One-Way", () => {
    expect(makeCastMock("Trigger: The ally uses Spellcasting to cast Fireball. Response\u2014Constitution Saving Throw: DC 13.").getOtherCastSpells()).toEqual([]);
    expect(makeCastMock("Zorvath uses Spellcasting to cast One-Way Passage.", "", "\u201cZorvath\u201d the Test").getOtherCastSpells().map((s: any) => s.name)).toEqual(["One-Way Passage"]);
  });

  it("drops the either from a choice of spells cast through Spellcasting", () => {
    const mock = makeCastMock("The jester uses Spellcasting to cast either Irresistible Dance or Vicious Mockery.");
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).toEqual(["Irresistible Dance", "Vicious Mockery"]);
  });

  it("parses a level qualifier, a cast count and Material component wording", () => {
    const mock = makeCastMock(
      "The fiend casts Fireball (level 5 version) twice, requiring no Material components and using Charisma as the spellcasting ability (spell save DC 21).",
    );
    const spells = mock.getOtherCastSpells();
    expect(spells).toHaveLength(1);
    expect(spells[0]).toMatchObject({ name: "Fireball", level: "5", ignoredComponents: ["material"], ability: "Charisma" });
    expect(spells[0].extra).toBeUndefined();
  });

  it("accepts a named spellcasting feature as the ability source", () => {
    const mock = makeCastMock(
      "The knight casts Command (level 3 version), using the same spellcasting ability as Commanding Magic. The knight can't take this action again until the start of its next turn.",
    );
    const spells = mock.getOtherCastSpells();
    expect(spells).toHaveLength(1);
    expect(spells[0]).toMatchObject({ name: "Command", level: "3" });
    expect(spells[0].ability).toBeUndefined();
  });

  it.each([
    "The lurker casts Counterspell in response to that spell's trigger, using the spellcasting ability from Spellcasting.",
    "The lurker casts Counterspell in response to that spell’s trigger, using the same spellcasting ability as Spellcasting.",
    "The lurker casts Counterspell in response to that spell's trigger, using the spellcasting ability in Spellcasting (Psionics).",
  ])("reads a reaction cast in response to a spell's trigger: %s", (text) => {
    expect(makeCastMock(text).getOtherCastSpells().map((s: any) => s.name)).toEqual(["Counterspell"]);
  });

  it("reads a DC beside the cast spell as its save DC, keeping the level", () => {
    const spells = makeCastMock(
      "The lurker casts Burning Hands (DC 14, level 2 version) in response to that spell's trigger, using the spellcasting ability in Spellcasting.",
    ).getOtherCastSpells();
    expect(spells).toHaveLength(1);
    expect(spells[0]).toMatchObject({ name: "Burning Hands", level: "2", dc: 14 });
    expect(spells[0].extra).toBeUndefined();
  });

  it("carries a (self only) qualifier through as a self target", () => {
    const mock = makeCastMock(
      "The fiend casts Dispel Magic, Invisibility (self only), Misty Step, or Suggestion, requiring no Material components and using the same spellcasting ability as Spellcasting.",
    );
    const spells = mock.getOtherCastSpells();
    expect(spells.map((s: any) => s.name)).toEqual(["Dispel Magic", "Invisibility", "Misty Step", "Suggestion"]);
    expect(spells[1]).toMatchObject({ targetSelf: true, extra: "self only", ignoredComponents: ["material"] });
    expect(spells[0].targetSelf).toBeUndefined();
  });

  it("still parses a single spell with an explicit ability", () => {
    const mock = makeCastMock(
      "The drider casts Darkness, requiring no spell components and using Wisdom as the spellcasting ability (spell save DC 14).",
    );
    expect(mock.getOtherCastSpells()).toEqual([{ name: "Darkness", ignoredComponents: ["vocal", "somatic", "material"], ability: "Wisdom" }]);
  });

  it("still parses the on itself form", () => {
    const mock = makeCastMock(
      "The dragon casts Greater Invisibility on itself, requiring no spell components and using the same spellcasting ability as Spellcasting.",
    );
    const spells = mock.getOtherCastSpells();
    expect(spells).toHaveLength(1);
    expect(spells[0]).toMatchObject({ name: "Greater Invisibility", targetSelf: true, extra: "on itself", ignoredComponents: ["vocal", "somatic", "material"] });
  });

  it("waives only the named components", () => {
    const mock = makeCastMock(
      "The hag casts Sleep, requiring no Somatic or Material components and using Wisdom as the spellcasting ability.",
    );
    expect(mock.getOtherCastSpells()).toEqual([{ name: "Sleep", ignoredComponents: ["somatic", "material"], ability: "Wisdom" }]);
  });

  it("leaves components alone when the text does not waive them", () => {
    const mock = makeCastMock("The mage casts Fireball, using Intelligence as the spellcasting ability.");
    expect(mock.getOtherCastSpells()).toEqual([{ name: "Fireball", ability: "Intelligence" }]);
  });

  it("reads a named NPC's cast", () => {
    const mock = makeCastMock("Lord Vandar casts Dispel Magic, Hold Person, or Banishment (level 5 version), using Charisma as the spellcasting ability (spell save DC 19).");
    const spells = mock.getOtherCastSpells();
    expect(spells.map((s: any) => s.name)).toEqual(["Dispel Magic", "Hold Person", "Banishment"]);
    expect(spells[2]).toMatchObject({ level: "5", ability: "Charisma" });
  });

  it("reads a named NPC's reaction cast in response to a trigger", () => {
    const mock = makeCastMock("Vex casts Counterspell or Shield in response to the spell’s trigger, using the same spellcasting ability as Spellcasting.");
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).toEqual(["Counterspell", "Shield"]);
  });

  it("reads 'its spellcasting ability', a save DC before it and a footnote asterisk", () => {
    const mock = makeCastMock("The spirit casts the Sleep* spell (spell save DC 10), using Intelligence as its spellcasting ability, requiring no material components.");
    expect(mock.getOtherCastSpells()).toEqual([{ name: "Sleep", ability: "Intelligence" }]);
  });

  it("reads a spellcasting modifier and a cast with no comma before the ability", () => {
    expect(makeCastMock("Vex casts Cure Wounds or Sanctuary, using Wisdom as the spellcasting modifier (spell save DC 15).")
      .getOtherCastSpells().map((s: any) => s.name)).toEqual(["Cure Wounds", "Sanctuary"]);
    expect(makeCastMock("Vex casts Disguise Self using the same spellcasting ability as Spellcasting.")
      .getOtherCastSpells().map((s: any) => s.name)).toEqual(["Disguise Self"]);
  });

  it("reads 'the spellcasting ability from Spellcasting' and 'spell-casting'", () => {
    expect(makeCastMock("The mage casts Misty Step using the spellcasting ability from Spellcasting.").getOtherCastSpells().map((s: any) => s.name)).toEqual(["Misty Step"]);
    expect(makeCastMock("The hulk casts Invisibility on itself, requiring no spell components and using Wisdom as the spell-casting ability.").getOtherCastSpells())
      .toEqual([{ name: "Invisibility", extra: "on itself", targetSelf: true, ignoredComponents: ["vocal", "somatic", "material"], ability: "Wisdom" }]);
  });

  it("reads a bare cast of capitalised spells, and nothing from 'casts a spell'", () => {
    expect(makeCastMock("The warpriest casts Bless, Dispel Magic, Healing Word, or Lesser Restoration.").getOtherCastSpells().map((s: any) => s.name))
      .toEqual(["Bless", "Dispel Magic", "Healing Word", "Lesser Restoration"]);
    expect(makeCastMock("Trigger: The spellsword is hit by an attack roll. Response: The spellsword casts the Shield spell. Until the start of their next turn, the spellsword has a +5 bonus to AC.").getOtherCastSpells().map((s: any) => s.name))
      .toEqual(["Shield"]);
    expect(makeCastMock("When a creature within 30 feet casts a spell, the golem can take a Reaction.").getOtherCastSpells()).toEqual([]);
    expect(makeCastMock("The dragon casts darkness.").getOtherCastSpells()).toEqual([]);
  });

  it("adds the substitutes for a spell the feature casts, cast the same way", () => {
    const mock = makeCastMock(
      "The fiend casts Fireball (level 5 version) twice, requiring no Material components and using Charisma as the spellcasting ability (spell save DC 21). It can replace one Fireball with Hold Monster (level 7 version) or Wall of Fire.",
      "1",
    );
    const shared = { ignoredComponents: ["material"], ability: "Charisma", consumeType: "itemUses", quantity: "1" };
    expect(mock.getOtherCastSpells()).toEqual([
      { name: "Fireball", level: "5", ...shared },
      { name: "Hold Monster", level: "7", ...shared },
      { name: "Wall of Fire", ...shared },
    ]);
  });

  it("ignores a replacement for something the feature does not cast", () => {
    const mock = makeCastMock(
      "The dragon casts Shatter, using the same spellcasting ability as Spellcasting. It can replace one attack with a use of Spellcasting to cast Fog Cloud.",
    );
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).toEqual(["Shatter"]);
  });

  it("does not duplicate a substitute the feature already casts", () => {
    const mock = makeCastMock(
      "The mage casts Fireball or Lightning Bolt, using Intelligence as the spellcasting ability. It can replace one Fireball with Lightning Bolt or Ice Storm.",
    );
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).toEqual(["Fireball", "Lightning Bolt", "Ice Storm"]);
  });

  it("still parses the uses Spellcasting to cast form", () => {
    const mock = makeCastMock("The mage uses Spellcasting to cast Misty Step, and it can move up to 10 feet.");
    expect(mock.getOtherCastSpells().map((s: any) => s.name)).toEqual(["Misty Step"]);
  });

  it("returns nothing for text that does not cast a spell", () => {
    const mock = makeCastMock("The giant makes two greatsword attacks.");
    expect(mock.getOtherCastSpells()).toEqual([]);
  });
});

// =============================================================================
// _getActivitiesType - Legendary Resistance always spends the actor resource
// =============================================================================
describe("DDBMonsterFeature.prototype._getActivitiesType for Legendary Resistance", () => {
  function makeTrait(name: string, type = "special") {
    // the trait's own shape after #generateActionData: special activation, no uses, no damage
    return makeFeatureMock({
      name,
      type,
      isAttack: false,
      isSave: false,
      actionData: {
        properties: {},
        damageParts: [],
        healingParts: [],
        activation: { type: "special", value: null, condition: "" },
        uses: { spent: null, max: null, recovery: [] },
      },
    });
  }

  it("2014 name with the per-day suffix gets a utility", () => {
    expect(makeTrait("Legendary Resistance (3/Day)")._getActivitiesType()).toBe("utility");
  });

  it("2024 lair and form spellings get a utility", () => {
    expect(makeTrait("Legendary Resistance (3/Day, or 4/Day in Lair)")._getActivitiesType()).toBe("utility");
    expect(makeTrait("Legendary Resistance (2/Day in This Form)")._getActivitiesType()).toBe("utility");
    expect(makeTrait("Legendary Resistance")._getActivitiesType()).toBe("utility");
    expect(makeTrait("Legendary Resistances")._getActivitiesType()).toBe("utility");
  });

  it("the Legendary Actions block itself still gets no activity", () => {
    // the factory builds the block summary as a legendary feature
    expect(makeTrait("Legendary Actions", "legendary")._getActivitiesType()).toBeNull();
  });
});

describe("DDBMonsterFeature.bonusWeaponMatch", () => {
  it("reads a dictionary weapon behind a leading magic bonus as a magic weapon", () => {
    const rapier = DDBMonsterFeature.bonusWeaponMatch("+1 Rapier");
    expect(rapier).toMatchObject({ name: "Rapier", weaponType: "martialM" });
    expect(rapier?.properties).toMatchObject({ fin: true, mgc: true });
    expect(DDBMonsterFeature.bonusWeaponMatch("+2 Longsword (Two-Handed)")).toMatchObject({ name: "Longsword" });
  });

  it("leaves other names to the prefix match or natural weapons", () => {
    for (const name of ["Rapier", "Longsword +1", "Silver Longsword", "Ice Spear", "+1 Claw", "Bite"]) {
      expect(DDBMonsterFeature.bonusWeaponMatch(name), name).toBeUndefined();
    }
  });
});

describe("DDBMonsterFeature.spellTagName", () => {
  it("drops a tag's alias and concentration marker, keeping its restriction", () => {
    expect(DDBMonsterFeature.spellTagName("Melf's Acid Arrow;Acid Arrow")).toBe("Melf's Acid Arrow");
    expect(DDBMonsterFeature.spellTagName("Melf's Acid Arrow;Acid Arrow (1/day)")).toBe("Melf's Acid Arrow (1/day)");
    expect(DDBMonsterFeature.spellTagName("hasteᶜ")).toBe("haste");
    expect(DDBMonsterFeature.spellTagName("Hold Person ᶜ (2/day)")).toBe("Hold Person (2/day)");
    expect(DDBMonsterFeature.spellTagName("Fireball")).toBe("Fireball");
  });
});

describe("DDBMonsterFeature.lairOptionSpells", () => {
  const names = (text: string) => DDBMonsterFeature.lairOptionSpells(text).map((spell) => spell.name);

  it("reads the spell a lair option casts, without its wording around it", () => {
    expect(names("The wyrm casts the fireball spell, requiring no spell components.")).toEqual(["fireball"]);
    expect(names("The wyrm casts wall of force.")).toEqual(["wall of force"]);
    expect(names("The wyrm casts mirage arcane, affecting one room of the lair.")).toEqual(["mirage arcane"]);
    expect(names("The wyrm casts the darkness spell three times, targeting different areas.")).toEqual(["darkness"]);
    expect(names("The wyrm casts the command spell on every creature it chooses.")).toEqual(["command"]);
    expect(names("The wyrm uses Spellcasting to cast detect thoughts.")).toEqual(["detect thoughts"]);
  });

  it("reads a choice of spells, a level and a waived concentration", () => {
    expect(names("The wyrm casts darkness, dispel magic, or misty step, using Intelligence as its spellcasting ability."))
      .toEqual(["darkness", "dispel magic", "misty step"]);
    expect(DDBMonsterFeature.lairOptionSpells("The wyrm casts the lightning bolt spell (at 5th level)."))
      .toEqual([{ name: "lightning bolt", level: "5" }]);
    expect(DDBMonsterFeature.lairOptionSpells("The wyrm casts the creation spell (as a 9th-level spell), which doesn't require concentration."))
      .toEqual([{ name: "creation", level: "9", noConcentration: true }]);
  });

  it("finds nothing where the monster casts no spell of its own", () => {
    expect(names("Each creature that casts a spell within 60 feet must succeed on a saving throw.")).toEqual([]);
    expect(names("Roll a die to determine which spell is cast.")).toEqual([]);
  });
});

describe("DDBMonsterFeature.lairOptionLabel", () => {
  it("names an unlabelled lair option from its opening sentence, then its text, then its place", () => {
    expect(DDBMonsterFeature.lairOptionLabel("A strong wind blows around the wyrm. Gases are dispersed.", 0)).toBe("Wind");
    expect(DDBMonsterFeature.lairOptionLabel("A cloud of sulfurous gas forms in a sphere.", 2)).toBe("Gas");
    expect(DDBMonsterFeature.lairOptionLabel("A tremor shakes the lair. Each creature falls prone.", 1)).toBe("Tremor");
    expect(DDBMonsterFeature.lairOptionLabel("The wyrm targets one creature. It must succeed on a save or fall into the water.", 1)).toBe("Water");
    expect(DDBMonsterFeature.lairOptionLabel("The wyrm glimpses the future.", 3)).toBe("Lair Action 4");
  });

  it("does not read 'its current space' or 'in that time' as a water current or time magic", () => {
    expect(DDBMonsterFeature.lairOptionLabel("The test mind pins one creature in its current space.", 0)).toBe("Lair Action 1");
    expect(DDBMonsterFeature.lairOptionLabel("One ally gains a bonus; if it does not use it in that time, it is lost.", 1)).toBe("Lair Action 2");
    expect(DDBMonsterFeature.lairOptionLabel("A swift current sweeps through the pool.", 0)).toBe("Current");
    expect(DDBMonsterFeature.lairOptionLabel("Time slows around the test sphinx.", 0)).toBe("Time");
  });
});

// =============================================================================
// matchRecharge - the recharge range from a feature's title or text
// =============================================================================

describe("DDBMonsterFeature.matchRecharge", () => {
  it("reads the recharge from the title", () => {
    expect(DDBMonsterFeature.matchRecharge("Test Breath (Recharge 5–6).", "The test drake exhales.")?.[1]).toBe("5–6");
    expect(DDBMonsterFeature.matchRecharge("Test Bite (Recharge 6; Requires Two Heads)", "")?.[1]).toBe("6");
    expect(DDBMonsterFeature.matchRecharge("Test Breaths (Recharge 5–6, Dragon Form Only)", "")?.[1]).toBe("5–6");
  });

  it("reads a recharge printed at the start of the text, after the bold title", () => {
    expect(DDBMonsterFeature.matchRecharge("Test Breath.", "(Recharge 5-6). The test drake exhales.")?.[1]).toBe("5-6");
  });

  it("ignores a recharge mentioned later in the text", () => {
    expect(DDBMonsterFeature.matchRecharge("Test Breath.", "The test drake exhales (Recharge 5-6) a cloud.")).toBeNull();
  });
});

// =============================================================================
// getUses - limited uses read from a feature's title
// =============================================================================
describe("DDBMonsterFeature.prototype.getUses from the title", () => {
  function titled(name: string) {
    return makeFeatureMock({
      name,
      titleHTML: null,
      isRecharge: null,
      strippedHtml: "Nothing in the text names a use.",
      actionData: { properties: {}, consumptionValue: null },
    });
  }

  it.each([
    ["Loathsome Limbs (4/Day)", "4", "day"],
    ["Indomitable (2/day)", "2", "day"],
    ["Legendary Resistance (3/Day, or 4/Day in Lair)", "3", "day"],
    ["Fireball (3/Day; 3rd-Level Spell)", "3", "day"],
    ["Rally (2/Short Rest)", "2", "sr"],
    ["Steady Aim (5/Long Rest)", "5", "lr"],
    ["Rouse (3/Short or Long Rest)", "3", "sr"],
    ["Rampage (1/Rest)", "1", "sr"],
    ["Brew (1/Day )", "1", "day"],
    ["Brew (2/Day", "2", "day"],
  ])("reads the per-period count in '%s'", (name, max, period) => {
    const uses = titled(name).getUses(true);
    expect(uses.max).toBe(max);
    expect(uses.spent).toBe(0);
    expect(uses.recovery).toEqual([{ period, type: "recoverAll", formula: undefined }]);
  });

  it("reads a per-rest count from the text", () => {
    const mock = makeFeatureMock({
      name: "Rouse",
      titleHTML: null,
      isRecharge: null,
      strippedHtml: "Rouse (2/Short or Long Rest). The test bard rallies an ally.",
      actionData: { properties: {}, consumptionValue: null },
    });
    const uses = mock.getUses(false);
    expect(uses.max).toBe("2");
    expect(uses.recovery).toEqual([{ period: "sr", type: "recoverAll", formula: undefined }]);
  });

  it.each([
    ["Relentless (Recharges after a Short or Long Rest)", "sr"],
    ["Aberrant Quickness (Recharge after a Short or Long Rest)", "sr"],
    ["Radiant Rebirth (Recharges after a Long Rest)", "lr"],
    ["Second Wind (Recharges after a Short Rest)", "sr"],
    ["Catalyst (Recharge after Short or Long Rest)", "sr"],
    ["Overdrive (Recharges after Finishing a Short or Long Rest)", "sr"],
    ["Frenzy (Recharges after a Long or Short Rest)", "sr"],
    ["Armor of Spiders (Mythic Trait; Recharges after a Short or Long Rest)", "sr"],
    ["Test Spores (recharges on a short or long rest)", "sr"],
    ["Test Ambush (Recharges on a Short Rest)", "sr"],
    ["Test Flight (Recharges on a Long Rest)", "lr"],
  ])("reads one use with its rest recovery from '%s'", (name, period) => {
    const uses = titled(name).getUses(true);
    expect(uses.max).toBe("1");
    expect(uses.recovery).toEqual([{ period, type: "recoverAll", formula: undefined }]);
  });

  it.each([
    "Benign Transportation (Recharges after the Conjurer Casts a Conjuration Spell of 1st Level or Higher)",
    "Summon Devil (Recharges after 9 Days)",
  ])("reads one use with no automatic recovery from '%s'", (name) => {
    const uses = titled(name).getUses(true);
    expect(uses.max).toBe("1");
    expect(uses.spent).toBe(0);
    expect(uses.recovery).toEqual([]);
  });

  it("reads a count whose parenthesis closes outside the title's markup", () => {
    const mock = titled("Brew (1/Day");
    mock.titleHTML = "<strong><em>Brew (1/Day</em>).</strong>";
    expect(mock.getUses(true)).toMatchObject({ max: "1", recovery: [{ period: "day", type: "recoverAll" }] });
  });

  it("reads the recharge from the full title when the name was stripped of it", () => {
    const mock = titled("Armor of Spiders (Mythic Trait)");
    mock.fullName = "Armor of Spiders (Mythic Trait; Recharges after a Short or Long Rest)";
    expect(mock.getUses(true).recovery).toEqual([{ period: "sr", type: "recoverAll", formula: undefined }]);
  });

  it("reads nothing from a title with no use wording", () => {
    const uses = titled("Amphibious").getUses(true);
    expect(uses.max).toBeNull();
    expect(uses.recovery).toEqual([]);
  });
});

describe("DDBMonsterFeature reaction triggers", () => {
  function reaction(text: string, { type = "reaction", condition = "" }: { type?: string; condition?: string } = {}) {
    return makeFeatureMock({
      name: "Snap Shut",
      type,
      strippedHtml: text,
      actionData: { properties: {}, activation: { type: undefined, value: null, condition } },
    });
  }

  it("reads a 2024 reaction's trigger sentence as its activation condition", () => {
    const activation = reaction("Snap Shut. Trigger: A creature touches the chest. Response: The chest bites it.").getActivation();
    expect(activation.type).toBe("reaction");
    expect(activation.condition).toBe("A creature touches the chest.");
  });

  it.each([
    ["Effect", "Trigger: The lantern is hit by an attack. Effect: The lantern dims."],
    ["Failure", "Trigger: The lantern would be moved. Failure: The lantern stays put."],
    ["a saving throw Response", "Trigger: The lantern is hit by an attack. Response\u2014Dexterity Saving Throw: DC 12, the attacker."],
    ["a hyphenated Response", "Trigger: The lantern is hit by an attack. Response - Dexterity Saving Throw: DC 12, the attacker."],
    ["a stray colon", "Trigger: The lantern is hit by an attack: Response: The lantern dims."],
  ])("ends the trigger at %s as well", (_label, text) => {
    expect(reaction(text).getActivation().condition).toMatch(/^The lantern (?:is hit by an attack|would be moved)\.$/);
  });

  it("keeps a reaction with no trigger, a condition already set, and other activations as they are", () => {
    expect(reaction("The chest bites a creature that touches it.").getActivation().condition).toBe("");
    expect(reaction("Trigger: A creature touches the chest. Response: It bites.", { condition: "When touched" }).getActivation().condition)
      .toBe("When touched");
    expect(reaction("Trigger: A creature touches the chest. Response: It bites.", { type: "bonus" }).getActivation().condition).toBe("");
  });
});

describe("DDBMonsterFeature.prototype.getActivationValue", () => {
  it("reads the cost in the feature's own title before its text", () => {
    // DDB glued the next option, whose heading has a stray period, into this one's text
    const glued = makeFeatureMock({ name: "Attack", fullName: "Attack (Costs 2 actions)", strippedHtml: "The lurker makes one claw attack. Summon Shadows. (Costs 3 actions). The lurker raises its shadows." });
    expect(glued.getActivationValue()).toBe(2);
  });

  it("ignores a later option's cost glued into a costless action's text", () => {
    const move = makeFeatureMock({ name: "Move", fullName: "Move", strippedHtml: "The lurker moves up to its speed. Claw. The lurker makes one claw attack. Wave (Costs 2 Actions). The lurker makes one attack with Wave." });
    expect(move.getActivationValue()).toBeNull();
    const opening = makeFeatureMock({ name: "Attack", fullName: "Attack", strippedHtml: "(Costs 2 Actions). The lurker makes one claw attack." });
    expect(opening.getActivationValue()).toBe(2);
  });

  it("reads a title's cost in uses or as a bare action count, but not a bare use limit", () => {
    const uses = makeFeatureMock({ name: "Flare", fullName: "Flare (Costs 3 Uses)", strippedHtml: "The lurker flares." });
    expect(uses.getActivationValue()).toBe(3);
    const bare = makeFeatureMock({ name: "Flare", fullName: "Flare (2 Actions)", strippedHtml: "The lurker flares." });
    expect(bare.getActivationValue()).toBe(2);
    const singular = makeFeatureMock({ name: "Flare", fullName: "Flare (Cost 2 Actions)", strippedHtml: "The lurker flares." });
    expect(singular.getActivationValue()).toBe(2);
    const limit = makeFeatureMock({ name: "Flare", fullName: "Flare (2 Uses)", strippedHtml: "The lurker flares." });
    expect(limit.getActivationValue()).toBeNull();
  });

  it("reads a title's cost followed by a semicolon", () => {
    const form = makeFeatureMock({ name: "Flare", fullName: "Flare (Costs 3 Actions; Lantern Form Only)", strippedHtml: "The lurker flares." });
    expect(form.getActivationValue()).toBe(3);
  });
});

describe("DDBMonsterFeature.legendaryCopyActivityIds", () => {
  const activity = (type: string, activation: string, name = "") => ({ type, name, activation: { type: activation } }) as any;

  it("makes only the attacks of a copied attack legendary", () => {
    const ids = DDBMonsterFeature.legendaryCopyActivityIds({
      attackMain: activity("attack", "action"),
      attackAlt: activity("attack", "action", "Versatile"),
      saveFollow: activity("save", "action"),
      checkEscape: activity("check", "action", "Escape Check"),
      damageLater: activity("damage", "turnStart"),
    });
    expect([...ids]).toEqual(["attackMain", "attackAlt"]);
  });

  it("makes everything but the escape check legendary without an attack", () => {
    const ids = DDBMonsterFeature.legendaryCopyActivityIds({
      saveMain: activity("save", "action"),
      checkEscape: activity("check", "action", "Escape Check"),
      checkOwn: activity("check", "action", "Perception"),
    });
    expect([...ids]).toEqual(["saveMain", "checkOwn"]);
  });

  it("leaves a special follow-up roll beside the option's own activity special", () => {
    const ids = DDBMonsterFeature.legendaryCopyActivityIds({
      saveMain: activity("save", "bonus"),
      damageSelf: activity("damage", "special", "Ends Inside"),
    });
    expect([...ids]).toEqual(["saveMain"]);
  });

  it("still spends the option on an action whose only activity is special", () => {
    const ids = DDBMonsterFeature.legendaryCopyActivityIds({ utilityMain: activity("utility", "special") });
    expect([...ids]).toEqual(["utilityMain"]);
  });
});

// =============================================================================
// _markOwnMagic - monster features whose text calls their own effect magic
// =============================================================================
describe("DDBMonsterFeature.prototype._markOwnMagic", () => {
  function magicMock(type: string, text: string, activityTypes: string[]) {
    const activities = Object.fromEntries(activityTypes.map((activityType, i) => [`act${i}`, { type: activityType }]));
    return makeFeatureMock({
      strippedHtml: text,
      data: { type, flags: {}, system: { properties: [], activities } },
    });
  }

  it("marks a magical save feature magical", () => {
    const mock = magicMock("feat", "The warden magically emits a pulse. DC 13 Wisdom saving throw.", ["save"]);
    DDBMonsterFeature.prototype._markOwnMagic.call(mock);
    expect(mock.data.system.properties).toEqual(["mgc"]);
    expect(mock.data.flags.midiProperties).toEqual({ magiceffect: true, magicdam: true });
  });

  it("keeps a weapon's damage nonmagical when only its rider is magic", () => {
    const mock = magicMock("weapon", "Hit: 5 (1d6 + 2) slashing damage, and the target is magically cursed.", ["attack"]);
    DDBMonsterFeature.prototype._markOwnMagic.call(mock);
    expect(mock.data.system.properties).toEqual([]);
    expect(mock.data.flags.midiProperties).toEqual({ magiceffect: true });
  });

  it("marks a weapon whose attack is magical", () => {
    const mock = magicMock("weapon", "Hit: 5 (1d6 + 2) slashing damage. This attack is magical.", ["attack"]);
    DDBMonsterFeature.prototype._markOwnMagic.call(mock);
    expect(mock.data.system.properties).toEqual(["mgc"]);
  });

  it("leaves features without a roll, and other magic, alone", () => {
    const passive = magicMock("feat", "The warden magically senses creatures within 30 feet.", ["utility"]);
    DDBMonsterFeature.prototype._markOwnMagic.call(passive);
    expect(passive.data.system.properties).toEqual([]);
    const resist = magicMock("feat", "The warden has advantage on saving throws against spells and other magical effects. DC 12 Dexterity saving throw.", ["save"]);
    DDBMonsterFeature.prototype._markOwnMagic.call(resist);
    expect(resist.data.system.properties).toEqual([]);
    expect(resist.data.flags.midiProperties).toBeUndefined();
  });
});

describe("DDBMonsterFeature damage-dealt drains", () => {
  it.each([
    "and the wraithling regains hit points equal to that amount.",
    "the thornback regains a number of hit points equal to the lightning damage dealt.",
    "the mire hag regains hit points equal to half the necrotic damage dealt.",
    "the gloomcat regains hit points equal to the amount of necrotic damage dealt.",
    "the leechling regains hit points equal to the total damage dealt to all targets.",
    "the drinker regains hit points equal to the damage the creature takes.",
    "and the test leech regains hp equal to that amount.",
  ])("reads a heal sized by the damage: %s", (text) => {
    expect(DDBMonsterFeature.DAMAGE_DEALT_HEAL.test(text)).toBe(true);
  });

  it.each([
    "the priest regains hit points equal to 1d10 + its level.",
    "the ward regains a number of hit points equal to twice the level of the spell.",
    "the husk regains hit points equal to any even result.",
    "the test mound regains hp equal to twice its challenge rating.",
    "the test serpent loses hp equal to that amount instead.",
    "the brawler gains temporary hit points equal to the damage dealt.",
  ])("leaves a heal with its own size alone: %s", (text) => {
    expect(DDBMonsterFeature.DAMAGE_DEALT_HEAL.test(text)).toBe(false);
  });

  it.each([
    "The target's hit point maximum is reduced by an amount equal to the necrotic damage taken.",
    "the target's Hit Point maximum decreases by an amount equal to the damage taken.",
    "its hit point maximum reduced by an amount equal to half the damage taken.",
    "Its Hit Points maximum decreases by an amount equal to half the force damage taken.",
    "or its hp maximum is reduced by an amount equal to the damage taken.",
    "or its hp maximum is reduced by amount equal to the necrotic damage taken.",
    "take 3 (1d6) acid damage, and its hp maximum is reduced by that amount.",
    "the target's hp maximum is also reduced by that amount.",
    "or its hp maximum is reduced by half the amount of acid damage dealt by the attack.",
    "its hp maximum is reduced by the total necrotic damage dealt.",
  ])("reads a hit point maximum reduction sized by the damage: %s", (text) => {
    expect(DDBMonsterFeature.HP_MAX_REDUCTION.test(text)).toBe(true);
  });

  it.each([
    "The target's hit point maximum is reduced by 5 (1d10).",
    "On a failure, the creature's hp maximum is reduced by 5 (1d10).",
    "its hp maximum decreases by 3 (1d6) for every 24 hours that elapse.",
  ])("leaves a fixed hit point maximum reduction alone: %s", (text) => {
    expect(DDBMonsterFeature.HP_MAX_REDUCTION.test(text)).toBe(false);
  });

  it.each([
    "the brawler gains temporary hit points equal to the damage dealt.",
    "the cultist gains a number of temporary hit points equal to half that necrotic damage.",
    "the knight gains temporary hit points equal to the extra damage dealt.",
    "the shade gains Temporary Hit Points equal to half the damage taken.",
    "the tree gains temporary hit points equal to half the damage done.",
    "The test singer then gains temporary hp equal to the single highest amount of psychic damage dealt.",
  ])("reads temporary hit points sized by the damage dealt: %s", (text) => {
    expect(DDBMonsterFeature.DAMAGE_DEALT_TEMP_HP.test(text)).toBe(true);
  });

  it.each([
    // damage the monster absorbs, not damage it deals
    "the test golem takes no damage and instead gains temporary hit points equal to half the damage.",
    "the fox gains temporary hit points equal to its proficiency bonus.",
    "the haunt gains temporary hit points equal to 5 times the number of unconscious creatures.",
    "the brawler regains hit points equal to the damage dealt.",
    "the test rat gains temporary hp equal to the target's remaining hp.",
  ])("leaves other temporary hit point sizes alone: %s", (text) => {
    expect(DDBMonsterFeature.DAMAGE_DEALT_TEMP_HP.test(text)).toBe(false);
  });

  it.each([
    ["Failure or Success: The brute gains", "The brute gains"],
    ["Success or  Failure:  The brute regains", "The brute regains"],
    ["Hit: The brute regains", "The brute regains"],
    ["The brute or its ally regains", "The brute or its ally regains"],
  ])("strips a leading outcome label: %s", (text, expected) => {
    expect(text.replace(DDBMonsterFeature.OUTCOME_LABEL, "")).toBe(expected);
  });
});

// =============================================================================
// participleHealLead - who regains a "..., regaining" heal
// =============================================================================
describe("DDBMonsterFeature.participleHealLead", () => {
  it.each([
    ["an opening trigger", "When the test spirit drops a foe to 0 hit points, it feeds on the remains, regaining 1d10 hit points.", "it"],
    ["an opening phrase and a second participle", "As a bonus action, the test lady can pick one corpse within 15 feet of it, draining it and regaining 3d6 hit points.", "the test lady"],
    ["one clause", "The test troll gnaws a bone, regaining 1d8 + 2 hit points.", "The test troll"],
    ["and then", "When the test troll is hit, it staggers, and then it gnaws on a bone, regaining 5 hit points.", "it"],
  ])("reads the subject past %s", (_label, sentence, lead) => {
    expect(DDBMonsterFeature.participleHealLead(sentence)?.trim().endsWith(lead)).toBe(true);
  });

  it("names the coordinated clause's own subject", () => {
    expect(DDBMonsterFeature.participleHealLead("The test troll slashes its foe and the ally drinks from a vial, regaining 5 hit points.")?.trim()).toMatch(/the ally drinks$/);
  });

  it("names no one through a possessive", () => {
    expect(DDBMonsterFeature.participleHealLead("The test spirit's allies within 30 feet feast, regaining 5 hit points.")).toBeNull();
  });

  it("leaves a sentence with no participle heal to the other readers", () => {
    expect(DDBMonsterFeature.participleHealLead("The test troll regains 10 hit points.")).toBeUndefined();
  });
});

// =============================================================================
// _getAttackActivity - the hit's target beside a save's area
// =============================================================================
describe("DDBMonsterFeature.prototype._getAttackActivity", () => {
  // the mocked factory base has no builder; hand back the options the attack would be built with
  const base = Object.getPrototypeOf(DDBMonsterFeature.prototype) as Record<string, unknown>;
  beforeAll(() => {
    base._getAttackActivity = (_names: unknown, options: Record<string, unknown>) => options;
  });
  afterAll(() => {
    delete base._getAttackActivity;
  });

  function attackOptions(props: Record<string, unknown>): Record<string, any> {
    const mock = makeFeatureMock({ templateType: "weapon", ...props });
    mock.actionData.damageParts = [];
    return mock._getAttackActivity({});
  }

  it("aims the hit at one creature when the save beside it reads an area", () => {
    const options = attackOptions({
      isSave: true,
      actionData: { target: { template: { type: "radius", size: "10" } } },
    });
    expect(options.targetOverride).toMatchObject({
      template: { type: "" },
      affects: { count: "1", type: "creature" },
    });
  });

  it("keeps the number of targets the attack roll names", () => {
    const options = attackOptions({
      isSave: true,
      strippedHtml: "Melee Attack Roll: +9, reach 10 ft., up to two targets. Hit: 20 (3d10 + 4) Bludgeoning damage. Strength Saving Throw: DC 16, each creature within 30 feet. Failure: Prone.",
      actionData: { target: { template: { type: "radius", size: "30" } } },
    });
    // "targets" may be objects as well as creatures
    expect(options.targetOverride.affects).toMatchObject({ count: "2", type: "creatureOrObject" });
    expect(DDBMonsterFeature.attackRollTargets("Melee Attack Roll: +5, reach 5 ft., one creature. Hit: 5 (1d6 + 2) damage.")).toEqual({ count: "1", type: "creature" });
    // a count after the hit is the save's, not the roll's
    expect(DDBMonsterFeature.attackRollTargets("Melee Attack Roll: +5, reach 5 ft. Hit: 5 (1d6 + 2) damage, and each of two creatures nearby saves.")).toEqual({ count: "1", type: "creature" });
  });

  it("leaves the target alone with no save, or a save with no area", () => {
    expect(attackOptions({ isSave: false, actionData: { target: { template: { type: "radius" } } } }).targetOverride).toBeUndefined();
    expect(attackOptions({ isSave: true, actionData: { target: { template: { type: "" } } } }).targetOverride).toBeUndefined();
  });

  it("merges a caller's target keys over the default", () => {
    const mock = makeFeatureMock({ templateType: "weapon", isSave: true, actionData: { damageParts: [], target: { template: { type: "cone" } } } });
    expect(mock._getAttackActivity({}, { targetOverride: { affects: { count: "2" } } }).targetOverride).toMatchObject({
      template: { type: "" },
      affects: { count: "2", type: "creature" },
    });
  });
});
