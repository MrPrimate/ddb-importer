/**
 * Item enrichers from the smaller partner books' item passes (Mage Hand Press, Chaosium, Kobold Press,
 * MonkeyDM). The mocks match ItemEnrichers.test.ts, which explains them.
 */
const loggerMock = vi.hoisted(() => ({
  warn: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
  verbose: vi.fn(),
}));

const parserLib = vi.hoisted(() => ({ DDBDataUtils: {} as any, DDBTemplateStrings: {} as any }));
const modules = vi.hoisted(() => ({ midiQolInstalled: true }));

vi.mock("../../../src/lib/_module", async () => ({
  logger: loggerMock,
  utils: (await vi.importActual<any>("../../../src/lib/Utils")).default,
  DDBSources: (await vi.importActual<any>("../../../src/lib/DDBSources")).default,
}));
vi.mock("../../../src/parser/spells/CharacterSpellFactory", () => ({ default: class {} }));
vi.mock("../../../src/parser/spells/DDBSpell", () => ({ default: class {} }));
vi.mock("../../../src/parser/lib/_module", () => parserLib);
vi.mock("../../../src/parser/enrichers/effects/_module", async () => ({
  AutoEffects: { effectModules: () => modules },
  EnchantmentEffects: {},
  ChangeHelper: (await vi.importActual<any>("../../../src/parser/enrichers/effects/ChangeHelper")).default,
  BehaviorHelper: (await vi.importActual<any>("../../../src/parser/enrichers/effects/BehaviorHelper")).default,
  EffectGenerator: {},
}));

import * as ItemEnrichers from "../../../src/parser/enrichers/item/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";
import { itemActivityId } from "../../../src/parser/enrichers/item/_ItemActivities";

type TEnricher = new (options: any) => any;

beforeAll(async () => {
  installActivityConfigStubs();
  const { default: DDBDataUtils } = await import("../../../src/parser/lib/DDBDataUtils");
  for (const key of Object.getOwnPropertyNames(DDBDataUtils)) {
    if (typeof (DDBDataUtils as any)[key] === "function") {
      parserLib.DDBDataUtils[key] = (DDBDataUtils as any)[key].bind(DDBDataUtils);
    }
  }
  Object.assign(parserLib.DDBTemplateStrings, await import("../../../src/parser/lib/DDBTemplateStrings"));
});

/** An enricher for a record of the given book, with DDB's definition fields merged in. */
function named(Enricher: TEnricher, name: string, sourceId: number, definition: Record<string, any> = {}, parsingType = "wondrous"): any {
  const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {}, effects: [] };
  return makeEnricherData(Enricher, {
    name,
    is2014: false,
    data,
    ddbParser: {
      ddbItem: { chargesUsed: 0 },
      raw: { itemSpells: [] },
      data,
      parsingType,
      originalName: name,
      ddbName: name,
      ddbDefinition: { description: "", sources: [{ sourceId, sourceType: 1 }], properties: [], ...definition },
    },
  } as any);
}

const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

describe("small partner books item pass, first set (2026-12-06)", () => {

  it("sets the pools DDB's payload has no limited use for", () => {
    const pool = (Enricher: TEnricher, name: string, sourceId: number) => {
      const { uses } = named(Enricher, name, sourceId).override;
      return [uses.max, uses.recovery];
    };
    const dawn = [{ period: "dawn", type: "recoverAll" }];
    expect(pool(ItemEnrichers.LeonorasThroneOfIndolence, "Leonora's Throne of Indolence", 164)).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.RingOfBarrels, "Ring of Barrels", 164)).toEqual(["6", [{ period: "dawn", type: "formula", formula: "1d6" }]]);
    expect(pool(ItemEnrichers.GlamsyniShield, "Glamsyni Shield", 239)).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.UrorsShears, "Uror's Shears", 239)).toEqual(["1", []]);
    expect(pool(ItemEnrichers.BagOfCheer, "Bag of Cheer", 281)).toEqual(["3", dawn]);
    expect(pool(ItemEnrichers.GamblersCoin, "Gambler's Coin", 281)).toEqual(["3", dawn]);
    expect(pool(ItemEnrichers.SoulFigurine, "Soul Figurine", 281)).toEqual(["1", []]);
  });

  it("gives the gunslinger's reload firearms their magazine from the Reload property", () => {
    const reload = { name: "Reload", notes: "10", description: "You can fire this many shots before you must reload." };
    const handgun = named(ItemEnrichers.Handgun, "Handgun", 197, { properties: [reload] }, "weapon");
    expect(handgun.override.uses).toMatchObject({ max: "10" });
    expect(names(handgun)).toEqual(["Reload (Action)", "Reload (Bonus Action)"]);
    expect(handgun.additionalActivities[0].overrides.data.duration).toMatchObject({ units: "inst" });
    const gatling = named(ItemEnrichers.GatlingGun, "Gatling Gun", 197, { properties: [{ ...reload, notes: "40" }] }, "weapon");
    expect(gatling.override.uses).toMatchObject({ max: "40" });
    // another book's record of the same name is not a reload firearm
    expect(named(ItemEnrichers.Magnum, "Magnum", 1, { properties: [{ ...reload, notes: "6" }] }, "weapon").override).toBeNull();
  });

  it("makes the Steinhardt's cannon and its ammunition cannonballs", () => {
    expect(named(ItemEnrichers.Cannon, "Cannon (Steinhardt's)", 249, {}, "weapon").override.data).toEqual({ "system.ammunition.type": "cannonballs" });
    expect(named(ItemEnrichers.Cannon, "Cannon", 1, {}, "weapon").override).toEqual({});
    expect(named(ItemEnrichers.Cannonball, "Cannonball", 249).override.data).toEqual({ "system.type.subtype": "cannonballs" });
    expect(named(ItemEnrichers.Cannonball, "Cannonball", 1).override).toBeNull();
    // every Steinhardt's cannon fires the same ammunition as its cannonballs
    const crumbler = named(ItemEnrichers.UnstableCrumbler, "Unstable Crumbler", 249, {}, "weapon");
    expect(crumbler.override.data.system.ammunition).toEqual({ type: "cannonballs" });
    const shell = named(ItemEnrichers.ExplosiveCannonball, "Explosive Cannonball", 249);
    expect(shell.documentStub).toMatchObject({ documentType: "consumable", systemType: { value: "ammo" } });
    expect(shell.override).toMatchObject({ data: { "system.type.subtype": "cannonballs" }, uses: { max: "", autoDestroy: false } });
    expect(shell.activity.data.save.dc).toEqual({ calculation: "", formula: "8 + @abilities.str.mod + @prof" });
  });

  it("flies the throne at will and spends the dawn use only on the feast", () => {
    const throne = named(ItemEnrichers.LeonorasThroneOfIndolence, "Leonora's Throne of Indolence", 164);
    expect(throne.activity).toMatchObject({ name: "Take Flight", noConsumeTargets: true });
    expect(effect(throne, "Leonora's Throne: Flying").changes.map((change: any) => change.key))
      .toEqual(["system.attributes.movement.speeds.fly", "system.attributes.movement.hover"]);
    expect(throne.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("applies Memento Mori from the reading, only for the Valda's Spire letter", () => {
    const letter = named(ItemEnrichers.MementoMori, "Memento Mori", 164);
    expect(letter.clearAutoEffects).toBe(true);
    expect(letter.effects[0]).toMatchObject({ options: { transfer: false } });
    expect(letter.override.uses).toMatchObject({ max: "1" });
    expect(letter.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    const other = named(ItemEnrichers.MementoMori, "Memento Mori", 306);
    expect([other.type, other.activity, other.effects, other.clearAutoEffects, other.override]).toEqual([null, null, [], false, null]);
  });

  it("scales the ring of barrels' charges and keeps the parsed escape check", () => {
    const ring = named(ItemEnrichers.RingOfBarrels, "Ring of Barrels", 164);
    expect(ring.activity).toMatchObject({ primaryOnly: true, addConsumptionScalingMax: "3", addScalingMode: "amount" });
    expect(effect(ring, "Ring of Barrels: Trapped in a Barrel (Medium)").statuses).toEqual(["Restrained"]);
    expect(effect(ring, "Ring of Barrels: Trapped in a Barrel (Small or smaller)").statuses).toBeUndefined();
  });

  it("gives the tomes their attunement checks and conditional benefits", () => {
    const check = (enricher: any) => enricher.additionalActivities.find((activity: any) => activity.init.name === "Attunement Check").build.checkOverride;
    expect(check(named(ItemEnrichers.BookOfDzyan, "Book of Dzyan", 200))).toMatchObject({ ability: "int", associated: ["arc"], dc: { formula: "20" } });
    expect(check(named(ItemEnrichers.PnakoticManuscripts, "Pnakotic Manuscripts", 200))).toMatchObject({ ability: "int", associated: ["rel"], dc: { formula: "15" } });
    // dnd5e 6 reads only the roll config's bonus
    expect(named(ItemEnrichers.PnakoticManuscripts, "Pnakotic Manuscripts", 200).effects[0].changes.map((change: any) => change.key))
      .toEqual(["system.attributes.init.roll.bonus"]);
    expect(check(named(ItemEnrichers.TheKingInYellow, "The King in Yellow", 200))).toMatchObject({ ability: "cha", associated: ["prf"], dc: { formula: "15" } });
    // the check is how the tome is attuned, so it is usable before attunement
    const dzyanCheck = named(ItemEnrichers.BookOfDzyan, "Book of Dzyan", 200).additionalActivities.find((activity: any) => activity.init.name === "Attunement Check");
    expect(dzyanCheck.overrides.data.visibility).toEqual({ requireMagic: false });
    const hsan = named(ItemEnrichers.SevenCrypticalBooksOfHsan, "Seven Cryptical Books of Hsan", 200);
    expect(hsan.effects[0]).toMatchObject({ options: { transfer: true, disabled: true } });
    const king = named(ItemEnrichers.TheKingInYellow, "The King in Yellow", 200);
    expect(king.effects.map((e: any) => [e.ac5eOnly ?? false, e.ac5eNever ?? false])).toEqual([[true, false], [false, true]]);
    expect(king.additionalActivities[0].build.activationOverride.type).toBe("longRest");
  });

  it("moves the Call Deity cast off the long rest use and casts the book's spells with Charisma", async () => {
    const king = named(ItemEnrichers.TheKingInYellow, "The King in Yellow", 200);
    const cast = (id: string, spell: string) => ({ type: "cast", name: `${spell} (The King in Yellow)`, consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }, spell: { uuid: `Compendium.test.spells.Item.${id}` } });
    king.data.system.activities = { a: cast("a", "Contact Deity"), b: cast("b", "Call Deity") };
    await king.cleanup();
    const { a, b } = king.data.system.activities;
    expect(a.consumption.targets[0].type).toBe("itemUses");
    expect(b.consumption.targets[0].type).toBe("activityUses");
    expect([a.spell.ability, b.spell.ability]).toEqual(["cha", "cha"]);
    expect(b.activation.type).toBe("action");
    // unavailable until a long rest's roll of 1 restores it
    expect([b.uses.spent, b.spell.spellbook]).toEqual([1, false]);
    // a use restored on a 1 is lost at the next long rest
    expect(b.uses.recovery).toEqual([{ period: "lr", type: "loseAll", formula: "" }]);
  });

  it("enchants a weapon with each charm", () => {
    const charm = (name: string) => named(ItemEnrichers.WeaponCharm, name, 281);
    const keys = (enricher: any) => enricher.effects[0].changes.map((change: any) => `${change.key}=${change.value}`);
    const blade = charm("Blade Weapon Charm, +2");
    expect(blade.activity.data.restrictions).toEqual({ type: "weapon", allowMagical: true });
    expect(keys(blade)).toEqual(["name={} (Blade Charm)", "system.properties=mgc", "system.attunement=required", "system.magicalBonus=2"]);
    expect(blade.effects[0].changes.at(-1).type).toBe("upgrade");
    // the charm needs no attunement of its own, so it can be attached
    expect(blade.activity.data.visibility).toEqual({ requireMagic: false });
    expect(blade.override).toEqual({ data: { "system.attunement": "" } });
    const bolt = charm("Lightning Bolt Weapon Charm").effects[0].changes;
    expect(bolt.map((change: any) => change.key)).toEqual(expect.arrayContaining(["system.damage.base.types", "activities[attack].damage.parts"]));
    expect(JSON.parse(bolt.find((change: any) => change.key === "activities[attack].damage.parts").value)).toMatchObject({ number: 1, denomination: 6, types: ["lightning"] });
    expect(charm("Quiver Weapon Charm").effects[0].changes.find((change: any) => change.value === "lod"))
      .toMatchObject({ value: "lod", type: "subtract" });
    expect(effect(charm("Flame Weapon Charm"), "Flame Weapon Charm").options).toMatchObject({ durationSeconds: null, expiry: null });
    const hook = charm("Hook Weapon Charm");
    expect(hook.effects[0].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Recall the Weapon")]);
    const root = charm("Weapon Charms");
    expect([root.type, root.activity, root.effects, root.override]).toEqual([null, null, [], null]);
  });

  it("rolls the right dice for the figurine, coin and bag", () => {
    expect(named(ItemEnrichers.SoulFigurine, "Soul Figurine", 281).activity.data.healing).toMatchObject({ number: 2, denomination: 10, bonus: "10" });
    expect(named(ItemEnrichers.GamblersCoin, "Gambler's Coin", 281).activity.data.roll.formula).toBe("1d2");
    expect(named(ItemEnrichers.BagOfCheer, "Bag of Cheer", 281).activity.data.roll.formula).toBe("1d10");
  });

  it("cuts a creature's thread with the shears' one use and uses Dexterity for the torture tools", () => {
    const shears = named(ItemEnrichers.UrorsShears, "Uror's Shears", 239);
    expect(shears.activity.data.attack).toMatchObject({ bonus: "1", type: { value: "melee" } });
    expect(names(shears)).toEqual(["Cut the Thread", "The Thread Holds", "Fated Edge"]);
    expect(shears.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    // the 10d10 is for a success only, so it is not the save's damage
    expect(shears.additionalActivities[0].build.damageParts ?? []).toEqual([]);
    expect(shears.additionalActivities[1].init.type).toBe("damage");
    const tools = named(ItemEnrichers.TortureTools, "Torture Tools", 249, {}, "tool");
    expect(tools.activity.data.check.ability).toBe("dex");
    expect(tools.override.data).toEqual({ "system.ability": "dex" });
    expect(tools.effects.map((e: any) => [e.ac5eOnly ?? false, e.ac5eNever ?? false])).toEqual([[true, false], [false, true]]);
    expect(tools.effects[1].changes[0]).toMatchObject({ key: "system.skills.itm.roll.bonus", value: "2 * @prof" });
    const other = named(ItemEnrichers.TortureTools, "Torture Tools", 1, {}, "tool");
    expect([other.activity, other.additionalActivities, other.override, other.effects]).toEqual([null, [], null, []]);
  });

  it("lets the carving and Reaper's Ammunition be used before attunement and spends the ammunition's use", () => {
    expect(named(ItemEnrichers.SacrificialBrand, "Drawn Sacrificial Brand", 249).activity.data.visibility).toEqual({ requireMagic: false });
    const reaper = named(ItemEnrichers.ReapersAmmunition, "Reaper's Ammunition", 281);
    expect(reaper.override.uses).toMatchObject({ max: "1" });
    expect(reaper.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("pours the cannonballs out as a region that rolls the slip save", () => {
    const balls = named(ItemEnrichers.PortableCannonballs, "Portable Cannonballs", 164);
    const pour = balls.additionalActivities.find((activity: any) => activity.init.name === "Pour Out as Ball Bearings");
    expect(pour.init.type).toBe("utility");
    expect(JSON.stringify(pour.overrides.data.behaviors[0])).toContain("Slip on the Bearings");
    expect(effect(balls, "Portable Cannonballs: Slipped").activityMatch).toBe("Slip on the Bearings");
    const midair = balls.additionalActivities.find((activity: any) => activity.init.name === "Expand in Midair");
    expect(midair.build.damageParts[0]).toMatchObject({ number: 2, denomination: 12, bonus: "@abilities.dex.mod" });
  });

  it("gates the Guardian shield's initiative bonus on not being incapacitated", () => {
    const shield = named(ItemEnrichers.GuardianShield, "Shield, +1 (Guardian)", 269, {}, "armor");
    shield.data.effects = [{ name: "Shield, +1 (Guardian)", system: { changes: [
      { key: "system.attributes.ac.bonus", value: "1", type: "add", priority: 20 },
      { key: "system.attributes.init.roll.bonus", value: "2", type: "add", priority: 20 },
    ] } }];
    shield.override.func({ enricher: shield });
    const [ac, init] = shield.data.effects[0].system.changes;
    expect(ac.conditions).toBeUndefined();
    expect(JSON.parse(init.conditions)).toEqual({ o: "NOT", v: { k: "statuses.incapacitated", o: "gte", v: 1 } });
  });

  it("gives the Cthulhu by Torchlight tools their Utilize DCs", () => {
    const kit = named(ItemEnrichers.FingerprintKit, "Fingerprint Kit", 200, { description: "Utilize: ..." }, "tool");
    expect(kit.activity.data.check).toMatchObject({ ability: "int", dc: { formula: "20" } });
    expect(kit.additionalActivities[0].overrides.data.check).toMatchObject({ ability: "int", dc: { formula: "15" } });
    const board = named(ItemEnrichers.Witchboard, "Witchboard", 200, { description: "Utilize: ..." }, "tool");
    expect(board.activity.data.check).toMatchObject({ ability: "cha", dc: { formula: "15" } });
  });

});
