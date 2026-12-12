// @vitest-environment jsdom
/**
 * Pins for the text-driven monster zone enricher and the readers it shares with the lair
 * enricher. The monsters audit shows what each real stat block ends up with; what it cannot show
 * is which branch the text took (fire the action's own activity or build a sibling, follow the
 * monster or stay put), and that a same-named plain action on another monster changes nothing.
 * All wording here is synthetic.
 *
 * No vi.mock preamble, for the reasons given in ClassEnrichers.test.ts.
 */
import PlacedZone from "../../../src/parser/enrichers/monster/Generic/PlacedZone";
import StormOfCrows from "../../../src/parser/enrichers/monster/AbhorrentOverlord/StormOfCrows";
import ProtectiveSwarm from "../../../src/parser/enrichers/monster/Strigoi/ProtectiveSwarm";
import SnareTrap from "../../../src/parser/enrichers/monster/BladeScout/SnareTrap";
import DeepFreeze from "../../../src/parser/enrichers/monster/PenguZ/DeepFreeze";
import FreezeTree from "../../../src/parser/enrichers/monster/PenguZ/FreezeTree";
import LairActions from "../../../src/parser/enrichers/monster/Generic/LairActions";
import { parseShape, parseTrigger, terrainTypes } from "../../../src/parser/enrichers/monster/Generic/_ZoneText";
import { MOVEMENT_EVENTS } from "../../../src/parser/enrichers/data/RegionBuilders";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

interface IParsed {
  isSave?: boolean;
  type?: string;
  template?: { type: string; size: string };
  damage?: boolean;
}

/** A monster feature enricher: the text and what the parser made of it sit on the parser. */
function zone(text: string, { isSave = true, type = "action", template, damage = false }: IParsed = {}, name = "Test Zone"): any {
  return makeEnricherData(PlacedZone as any, {
    name,
    actions: null,
    data: { name },
    ddbParser: {
      strippedHtml: text,
      isSave,
      type,
      actionData: { damageParts: damage ? [{}] : [], healingParts: [], target: { template: template ?? {} } },
    },
  });
}

function behaviors(e: any): any[] {
  return e.activity.data?.behaviors ?? [];
}

function macro(e: any): any {
  return behaviors(e).find((b: any) => b.type === "ddbMacro");
}

describe("PlacedZone: text with no zone wording changes nothing", () => {
  it.each([
    ["Test Breath (Recharge 5-6). The thing exhales gas in a 30-foot cone. Each creature in that area must make a DC 14 Constitution saving throw, taking 21 (6d6) poison damage on a failed save."],
    ["Test Burst. When the thing dies, it explodes. Each creature within 5 feet of it must make a DC 10 Dexterity saving throw or take 4 (1d8) fire damage."],
    // the save belongs to a sphere the monster left behind, which is no token of its own
    ["Test Mimicry. It creates a sphere of fire within 60 feet. A creature that ends its turn within 5 feet of the sphere makes a DC 16 Dexterity saving throw."],
  ])("%s", (text) => {
    const e = zone(text, { template: { type: "cone", size: "30" } });
    expect(e.activity).toEqual({});
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
    expect(e.type).toBeNull();
    expect(e.keepParsedActivities).toBe(false);
  });
});

describe("PlacedZone: what the region fires", () => {
  const cloud = "Test Cloud (1/Day). A 10-foot radius of gas extends out from the thing and lasts for 1 minute. Any creature that starts its turn in that area must succeed on a DC 11 Constitution saving throw or be poisoned until the start of its next turn.";

  it("places an area that rolls nothing as it appears with a utility, and fires a free built save", () => {
    const e = zone(cloud);
    // using the parsed save to place the cloud would roll it for every creature already inside
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ removeDamageParts: true, noeffect: true });
    expect(macro(e).config.events).toEqual(["tokenTurnStart"]);
    expect(macro(e).config.args.activityName).toBe("Ongoing Save");
    const [fired] = e.additionalActivities;
    expect(fired.init).toEqual({ name: "Ongoing Save", type: "save" });
    expect(fired.build).toMatchObject({ generateConsumption: false, saveOverride: { ability: ["con"], dc: { formula: "11" } } });
    expect(e.effects).toEqual([expect.objectContaining({ activityMatch: "Ongoing Save", statuses: ["Poisoned"] })]);
    // the parser's own poisoned effect belonged to the roll the placer no longer makes
    expect(e.clearAutoEffects).toBe(true);
    expect(e.keepParsedActivities).toBe(false);
  });

  it("centres a cloud the parser gave no template on the monster, and leaves it where it was made", () => {
    expect(zone(cloud).activity.data.target.template).toMatchObject({ type: "radius", size: "10", stationary: true });
  });

  it("reads a size through DDB's soft hyphen", () => {
    expect(zone(cloud.replace("10-foot", "10\u00AD-foot")).activity.data.target.template).toMatchObject({ type: "radius", size: "10" });
  });

  it("treats 'must also' as the same save, even after a roll made as the area appears", () => {
    const e = zone("Test Spray. Grease covers a 10-foot square centered on a point within 30 feet, and the area is difficult terrain. Each creature standing in the area must succeed on a DC 16 Dexterity saving throw or fall prone. A creature that enters the area or ends its turn there must also succeed on a DC 16 Dexterity saving throw or fall prone.",
      { template: { type: "radius", size: "30" } });
    // no "only once per turn": entering and ending a turn there are separate behaviors, so an entry
    // on a turn does not swallow the save at the end of it
    const triggers = behaviors(e).filter((b: any) => b.type === "ddbMacro");
    expect(triggers.map((b: any) => b.config.events)).toEqual([["tokenEnter"], ["tokenTurnEnd"]]);
    // "enters" is the creature's own movement; the zone appearing or following its monster is not
    expect(macro(e).config.enterOn).toBe("movement");
    expect(macro(e).config.args.activityName).toBeUndefined();
    // the parser read the range as a radius
    expect(e.activity.data.target.template).toMatchObject({ type: "square", size: "10" });
    expect(e.activity.data.range).toMatchObject({ value: "30", units: "ft" });
    expect(behaviors(e)[0].type).toBe("difficultTerrain");
  });

  it("keeps one behavior when the text limits the save to once per turn", () => {
    const e = zone("Test Cloud. A cloud fills a 20-foot-radius sphere centered on a point within 60 feet. Each creature in the cloud must succeed on a DC 14 Constitution saving throw or take 7 (2d6) poison damage. A creature also makes this save when it enters the cloud or ends its turn there. A creature makes this save only once per turn.",
      { template: { type: "radius", size: "60" } });
    const triggers = behaviors(e).filter((b: any) => b.type === "ddbMacro");
    expect(triggers.map((b: any) => b.config.events)).toEqual([["tokenEnter", "tokenTurnEnd"]]);
  });

  it("fires a plain damage action on every movement when the text prices movement", () => {
    const e = zone("Test Spikes. The ground in a 20-foot square within 90 feet sprouts spikes. The area becomes difficult terrain for the duration. A creature takes 10 (3d6) piercing damage for each 5 feet it moves on this terrain.",
      { isSave: false, damage: true });
    expect(macro(e).config).toMatchObject({ events: MOVEMENT_EVENTS, oncePerTurn: false });
    expect(macro(e).config.args.activityName).toBeUndefined();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("PlacedZone: a sibling for a later roll that differs", () => {
  const breath = "Test Fog (Recharge 5-6). The thing exhales fog in a 20-foot radius centered on itself. Each creature in the area must make a DC 14 Constitution saving throw. On a failure, a creature takes 28 (8d6) poison damage. The fog lasts for 1 minute. A creature that starts its turn in the fog or enters the fog for the first time on a turn must succeed on a DC 14 Constitution saving throw or be poisoned until the end of its next turn.";

  it("builds a free save with its own effect and keeps the parser's activities", () => {
    const e = zone(breath, { template: { type: "radius", size: "20" } });
    expect(macro(e).config).toMatchObject({ events: ["tokenEnter", "tokenTurnStart"], args: { activityName: "Ongoing Save" } });
    const [sibling] = e.additionalActivities;
    expect(sibling.init).toEqual({ name: "Ongoing Save", type: "save" });
    expect(sibling.build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "14" } });
    // the breath's dice belong to the breath
    expect(sibling.build.generateDamage).toBe(false);
    expect(e.keepParsedActivities).toBe(true);
    const [effect] = e.effects;
    expect(effect).toMatchObject({ activityMatch: "Ongoing Save", statuses: ["Poisoned"], options: { transfer: false, expiry: "targetEnd" } });
    expect(sibling.overrides.data.effects[0]._id).toBe(effect.data._id);
    // a fog centred on the monster stays where it was breathed
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "20", stationary: true });
  });

  it("builds an effect-only utility when the later sentence rolls nothing", () => {
    const e = zone("Test Smoke. Each creature within 10 feet of it must make a DC 12 Constitution saving throw, taking 7 (2d6) poison damage on a failure. The smoke fills a 10-foot-radius sphere. A creature that enters the cloud for the first time on a turn or starts its turn there is poisoned until the end of its next turn.",
      { template: { type: "sphere", size: "10" } });
    expect(e.additionalActivities[0].init).toEqual({ name: "Ongoing Effect", type: "utility" });
    expect(macro(e).config.args.activityName).toBe("Ongoing Effect");
  });

  it("gives a breath that leaves cutting ground a Movement Damage sibling", () => {
    const e = zone("Test Shards (Recharge 5-6). It spits shards in a 60-foot cone. Each creature in that area must make a DC 19 Constitution saving throw, taking 42 (12d6) slashing damage on a failed save. The area becomes difficult terrain for 1 minute. When a creature moves into or within the area, it takes 7 (2d6) slashing damage for every 5 feet it travels.",
      { template: { type: "cone", size: "60" } });
    expect(behaviors(e).map((b: any) => b.type)).toEqual(["difficultTerrain", "ddbMacro"]);
    expect(macro(e).config).toMatchObject({ events: MOVEMENT_EVENTS, oncePerTurn: false, args: { activityName: "Movement Damage" } });
    const [moved] = e.additionalActivities;
    expect(moved.init).toEqual({ name: "Movement Damage", type: "damage" });
    expect(moved.build.damageParts).toHaveLength(1);
    expect(moved.overrides.noeffect).toBe(true);
    // the cone is the parser's, and a cone never follows anything
    expect(e.activity.data.target).toBeUndefined();
  });
});

describe("PlacedZone: follows the monster or stays put", () => {
  it.each([
    ["Test Smoke. Smoke fills a 30-foot-radius sphere centered on itself that moves with it. A creature that starts its turn there must succeed on a DC 15 Constitution saving throw or take 14 (4d6) fire damage.", { type: "sphere", size: "30" }, "30"],
    ["Test Storm. A 30-foot-tall cylinder of sand forms in its space and moves with it. The area within 5 feet of it is heavily obscured. A creature that starts its turn in that area must succeed on a DC 13 Strength saving throw or be restrained.", undefined, "5"],
    ["Test Spray. When a creature ends its turn within 30 feet of Testor, Testor sprays slime at it. The target must make a DC 19 Dexterity saving throw.", undefined, "30"],
  ])("follows and never cards the monster: %s", (text, template, size) => {
    const e = zone(text, { template: template as IParsed["template"] });
    const placed = e.activity.data.target.template;
    expect(placed).toMatchObject({ type: "radius", size });
    expect(placed.stationary).toBeUndefined();
    expect(macro(e).config.excludeSelf).toBe(true);
  });

  it("leaves a following aura the parser already read as a radius alone", () => {
    const e = zone("Test Aura. It manifests an aura of blades around itself. Each creature that starts its turn within 10 feet of it must make a DC 19 Dexterity saving throw.",
      { template: { type: "radius", size: "10" } });
    expect(e.activity.data.target).toBeUndefined();
    expect(macro(e).config.excludeSelf).toBe(true);
  });

  it("leaves an Emanation originating from the monster following it", () => {
    const e = zone("Test Swarm. Gnats fill a 10-foot Emanation originating from the test bat for 1 minute. A creature that ends its turn there must make a DC 12 Constitution saving throw.",
      { template: { type: "radius", size: "10" } });
    expect(e.activity.data.target).toBeUndefined();
    expect(macro(e).config.excludeSelf).toBe(true);
  });

  it("pins a burst's leftover terrain where the burst happened", () => {
    const e = zone("Test Blast (Recharge 6). Each creature within 15 feet of it must make a DC 16 Constitution saving throw. The area becomes difficult terrain for 1 minute.",
      { template: { type: "radius", size: "15" } });
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "15", stationary: true });
    expect(behaviors(e).map((b: any) => b.type)).toEqual(["difficultTerrain"]);
  });

  it("sets a point area down at range", () => {
    const e = zone("Test Fog. It creates a 40-foot-diameter sphere of fog within 60 feet of it. When a creature enters the fog for the first time on a turn or starts its turn there, it must make a DC 16 Constitution saving throw.");
    expect(e.activity.data.target.template).toMatchObject({ type: "sphere", size: "20" });
    expect(e.activity.data.range).toMatchObject({ value: "60", units: "ft" });
  });

  it("reads a line", () => {
    const e = zone("Test Gust (1/Day). A 10-foot-wide, 60-foot-long line of wind gusts from it for 1 minute. Each creature who starts their turn in that area must succeed on a DC 15 Strength saving throw or be pushed.");
    expect(e.activity.data.target.template).toMatchObject({ type: "line", size: "60", width: "10" });
  });
});

describe("PlacedZone: an always-on trait the parser gives no activity", () => {
  it("becomes a utility that carries the ground with the monster", () => {
    const e = zone("Test Mud. The ground within 15 feet of the mud thing is difficult terrain for other creatures.",
      { isSave: false, type: "special" }, "Test Mud");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Test Mud", activationType: "special" });
    const placed = e.activity.data.target.template;
    expect(placed).toMatchObject({ type: "radius", size: "15" });
    expect(placed.stationary).toBeUndefined();
    expect(behaviors(e)[0]).toMatchObject({ type: "difficultTerrain", config: { types: ["mud"] } });
  });

  it("leaves an action's own type alone", () => {
    expect(zone("Test Web. The web is difficult terrain.", { isSave: false, type: "action" }).type).toBeNull();
  });
});

describe("PlacedZone: terrain is typed from its own sentence", () => {
  it.each([
    ["It sends a shock wave through the ground in a 120-foot-radius circle. That area becomes difficult terrain for 1 minute.", []],
    ["It digs its roots in, shrouding a 20-foot radius. This area is difficult terrain.", []],
    ["It fills a 30-foot cube with hair. The web is difficult terrain, and it lasts for 1 minute.", ["web"]],
    ["A boggle makes a puddle of oil. The puddle is difficult terrain for all creatures except boggles.", []],
  ])("%s", (text, types) => {
    expect(behaviors(zone(`Test Ground. ${text}`, { template: { type: "cube", size: "30" } }))[0].config.types).toEqual(types);
  });
});

describe("PlacedZone: a fired save links a penalty the text names", () => {
  const options = { isSave: false, type: "bonus" };

  it("does not opt the fired save out of effect linking when the text names a penalty", () => {
    const e = zone("Test Shroud. The thing wraps itself in mist. While wrapped, each creature that starts its turn within 5 feet of the thing must succeed on a DC 12 Wisdom saving throw or have disadvantage on saving throws until the end of that creature's next turn.", options, "Test Shroud");
    const fired = e.additionalActivities.find((activity: any) => activity.init?.type === "save");
    expect(fired).toBeDefined();
    expect(fired.overrides?.noeffect).toBeUndefined();
  });

  it("still opts a save with nothing to apply out of effect linking", () => {
    const e = zone("Test Shroud. The thing wraps itself in mist. While wrapped, each creature that starts its turn within 5 feet of the thing must succeed on a DC 12 Wisdom saving throw or take 7 (2d6) necrotic damage.", options, "Test Shroud");
    const fired = e.additionalActivities.find((activity: any) => activity.init?.type === "save");
    expect(fired).toBeDefined();
    expect(fired.overrides?.noeffect).toBe(true);
  });
});

describe("_ZoneText, shared with the lair enricher", () => {
  it("answers through the lair enricher's own names", () => {
    const text = "Fog fills a 20-foot-radius sphere within 120 feet. A creature that starts its turn there must succeed on a DC 15 Constitution saving throw or be poisoned.";
    expect(LairActions.parseTrigger(text)).toEqual(parseTrigger(text));
    expect(LairActions.parseShape(text)).toEqual(parseShape(text));
    expect(LairActions.parseShape(text)?.template).toMatchObject({ type: "sphere", size: "20" });
  });

  it("reads a hyphenated square and keeps a boggle out of the mud", () => {
    expect(parseShape("a 10-foot-square puddle of oil")?.template).toMatchObject({ type: "square", size: "10" });
    expect(terrainTypes("difficult terrain for all creatures except boggles")).toEqual([]);
    expect(terrainTypes("the bog is difficult terrain")).toEqual(["mud"]);
  });
});

describe("AbhorrentOverlord StormOfCrows", () => {
  function storm(text: string): any {
    return makeEnricherData(StormOfCrows as any, {
      name: "Storm of Crows",
      actions: null,
      data: { name: "Storm of Crows" },
      ddbParser: { strippedHtml: text, isSave: true, type: "action", actionData: { damageParts: [{}], healingParts: [], target: { template: {} } } },
    });
  }

  it("keeps the swarm for its minutes while the monster concentrates", () => {
    const e = storm("Birds fill a 10-foot-radius sphere centered on a point within 60 feet. The sphere remains for 2 minutes or until the test lord loses concentration. A creature that starts its turn there must make a DC 12 Constitution saving throw, taking 5 (1d10) slashing damage on a failed save.");
    expect(e.activity.data.duration).toEqual({ value: "2", units: "minute", special: "", concentration: true, override: true });
    expect(behaviors(e).length).toBeGreaterThan(0);
  });

  it("leaves the duration alone without the concentration", () => {
    const e = storm("Birds fill a 10-foot-radius sphere within 60 feet. A creature that starts its turn there must make a DC 12 Constitution saving throw.");
    expect(e.activity.data.duration).toBeUndefined();
  });
});

describe("PenguZ DeepFreeze and FreezeTree", () => {
  function penguZ(Enricher: any, name: string, text: string, parsed: { isSave: boolean; type: string; template: { type: string; size: string } }): any {
    return makeEnricherData(Enricher, {
      name,
      actions: null,
      data: { name },
      ddbParser: { strippedHtml: text, isSave: parsed.isSave, type: parsed.type, actionData: { damageParts: parsed.isSave ? [{}] : [], healingParts: [], target: { template: parsed.template } } },
    });
  }

  it("makes the cube difficult terrain, places it for the concentration minutes and fires the save", () => {
    const e = penguZ(DeepFreeze, "Deep Freeze", "Test Chill. The test bird freezes a 5-foot Cube within 30 feet, making that area Difficult Terrain. This effect lasts while the bird maintains Concentration on it, up to 3 minutes. Constitution Saving Throw: DC 9, any creature that starts its turn in that area or enters it for the first time on a turn. Failure: 3 (1d6) Cold damage, and the target has the Stunned condition.",
      { isSave: true, type: "action", template: { type: "cube", size: "5" } });
    expect(e.type).toBe("utility");
    expect(behaviors(e)[0]).toMatchObject({ type: "difficultTerrain", config: { types: ["ice"] } });
    expect(macro(e).config.args.activityName).toBe("Ongoing Save");
    expect(e.activity.data.duration).toEqual({ value: "3", units: "minute", special: "", concentration: true, override: true });
    // the fired save joins the cube's concentration, so the condition ends with it; the minutes are a fallback cap
    expect(e.additionalActivities[0].overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    expect(e.effects).toMatchObject([{ statuses: ["Stunned"], options: { durationSeconds: 180 } }]);
  });

  it("leaves a cube with no terrain or concentration wording to the generic zone", () => {
    const e = penguZ(DeepFreeze, "Deep Freeze", "Test Chill. A 5-foot Cube within 30 feet chills. Constitution Saving Throw: DC 9, any creature that starts its turn in that area. Failure: 3 (1d6) Cold damage.",
      { isSave: true, type: "action", template: { type: "cube", size: "5" } });
    expect(behaviors(e).some((b: any) => b.type === "difficultTerrain")).toBe(false);
    expect(e.activity.data.duration).toBeUndefined();
  });

  it("leaves the frozen ground where it was placed, for its hours", () => {
    const text = "Test Frost. The test bird uses its feather to mark a tree within 5 feet of itself for 2 hours. The ground around that tree freezes in a 15-foot Emanation originating from the tree. That area is Difficult Terrain.";
    const e = penguZ(FreezeTree, "Freeze Tree", text, { isSave: false, type: "bonus", template: { type: "radius", size: "15" } });
    expect(e.movesWithMonster).toBe(false);
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "15", stationary: true });
    expect(behaviors(e)).toMatchObject([{ type: "difficultTerrain", config: { types: ["ice"] } }]);
    expect(e.activity.data.duration).toEqual({ value: "2", units: "hour", special: "", override: true });
  });
});

describe("BladeScout SnareTrap", () => {
  function trap(text: string): any {
    return makeEnricherData(SnareTrap as any, {
      name: "Snare Trap",
      actions: null,
      data: { name: "Snare Trap" },
      ddbParser: { strippedHtml: text, isSave: true, type: "action", actionData: { damageParts: [{}], healingParts: [], target: { template: {} } } },
    });
  }

  it("places the trap's own radius within reach, not a radius of the reach", () => {
    const e = trap("The test scout deploys a small spring trap on a solid surface within 5 feet of itself. Whenever an enemy enters a space within 15 feet of the trap or starts its turn there, it makes a DC 12 Dexterity saving throw or takes 7 (2d6) piercing damage.");
    expect(e.target).toEqual({ template: { type: "circle", size: "15" }, range: "5" });
    expect(e.activity.data.target.template).toMatchObject({ type: "circle", size: "15" });
    expect(e.activity.data.range).toMatchObject({ value: "5", units: "ft" });
    expect(macro(e)).toBeDefined();
    expect(e.minutes).toBeNull();
  });

  it("gives the placing activity the trap's lifetime, so its area expires with it", () => {
    const e = trap("The test scout deploys a small spring trap on a solid surface within 5 feet of itself. The trap lasts for 2 minutes. Whenever an enemy enters a space within 15 feet of the trap or starts its turn there, it makes a DC 12 Dexterity saving throw or takes 7 (2d6) piercing damage.");
    expect(e.activity.data.duration).toEqual({ value: "2", units: "minute", special: "", override: true });
  });
});

describe("PlacedZone: a swarm that reaches creatures as it moves", () => {
  it("fires a following swarm's save whenever it reaches a creature, for its concentration minute", () => {
    const text = "Test Swarm. Gnats fill a 10-foot Emanation originating from the test bat, which lasts for 1 minute or until its Concentration on it ends. Whenever the swarm enters a creature's space, or a creature ends its turn there, the creature makes a DC 12 Constitution saving throw (once per turn), taking 2 (1d4) poison damage on a failure.";
    const e: any = makeEnricherData(ProtectiveSwarm as any, {
      name: "Test Swarm",
      actions: null,
      data: { name: "Test Swarm" },
      ddbParser: { strippedHtml: text, isSave: true, type: "bonus", actionData: { damageParts: [{}], healingParts: [], target: { template: { type: "radius", size: "10" } } } },
    });
    expect(e.activity.data?.duration).toMatchObject({ value: "1", units: "minute", concentration: true });
    const macros = behaviors(e).filter((behavior: any) => behavior.type === "ddbMacro");
    expect(macros).toHaveLength(1);
    expect(macros[0].config).toMatchObject({ events: ["tokenEnter", "tokenTurnEnd"], oncePerTurn: true, enterOn: "any", excludeSelf: true });
    const save = e.additionalActivities.find((activity: any) => activity.init?.name === "Ongoing Save");
    expect(save.build.activationOverride.condition).toMatch(/^The swarm enters a creature's space/);
  });
});
