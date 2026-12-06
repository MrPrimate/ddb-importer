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
import { installActivityConfigStubs, setDnd5e61Features } from "../../_fixtures/ddb/stubs";
import { itemActivityId } from "../../../src/parser/enrichers/item/_ItemActivities";
import { findSRDItemSummon } from "../../../src/parser/companions/types/SRDItemSummonTable";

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

describe("small partner books item pass, second set (2026-12-06)", () => {

  const attack = (name: string | null, parts: any[] = []) => ({ type: "attack", name, damage: { parts }, duration: { units: "spec" } });
  const save = () => ({ type: "save", name: null, activation: {}, range: {}, target: {}, duration: {} });
  const run = (enricher: any, activities: Record<string, any>) => {
    enricher.data.system.activities = activities;
    enricher.override.func({ enricher });
    return enricher.data.system.activities;
  };

  it("names DDB's restricted attacks and keeps the weapon's damage beside them", () => {
    const ash = named(ItemEnrichers.Ashbringer, "Ashbringer (True State)", 285, {}, "weapon");
    expect(ash.activity.additionalDamageIncludeBase).toBe(true);
    expect(ash.keepParsedActivities).toBe(true);
    const { a, b, c } = run(ash, { a: attack(null), b: attack("Restriction: if the target is Undead"), c: save() });
    expect([a.name, b.name, c.name]).toEqual([null, "Against Undead", "Wake of Ashes"]);
    expect(b.duration.units).toBe("inst");
    expect(c.target.template).toMatchObject({ type: "radius", size: "10" });
    // the Repel Undead save rolls its own damage, so DDB's attack for it goes
    const vengeance = named(ItemEnrichers.LightsVengeance, "Light's Vengeance", 285, {}, "weapon");
    const left = run(vengeance, { a: attack(null), b: attack("Restriction: against Undead"), c: attack("Restriction: Repel Undead"), d: save() });
    expect(Object.values(left).map((activity: any) => activity.name)).toEqual([null, "Against Undead", "Repel Undead"]);
  });

  it("adds Steal Life only to the Ashbringer records that name it", () => {
    expect(names(named(ItemEnrichers.Ashbringer, "Ashbringer (True State)", 285, {}, "weapon"))).toEqual([]);
    const corrupted = named(ItemEnrichers.Ashbringer, "Corrupted Ashbringer", 285, { description: "<p>Steal Life.</p>" }, "weapon");
    expect(names(corrupted)).toEqual(["Steal Life"]);
    expect(corrupted.additionalActivities[0].build).toMatchObject({ generateHealing: true, generateDamage: false });
  });

  it("folds Sulfuras's unconditional extra fire onto the attack and makes the save Eruption", () => {
    const sulfuras = named(ItemEnrichers.SulfurasHandOfRagnaros, "Sulfuras, Hand of Ragnaros", 313, {}, "weapon");
    const fire = { number: 1, denomination: 10, types: ["fire"] };
    const left = run(sulfuras, { a: attack(null, [{ number: 2, denomination: 6 }]), b: attack("Restriction: an extra 1d10 Fire damage", [fire]), c: save() });
    expect(Object.keys(left)).toEqual(["a", "c"]);
    expect(left.a.damage.parts).toEqual([{ number: 2, denomination: 6 }, fire]);
    expect(left.c).toMatchObject({ name: "Eruption", range: { value: "120" }, target: { template: { type: "cylinder", size: "10", height: "60" } } });
    expect(left.c.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
  });

  it("scopes the warglaives' resistance-piercing psychic to the Fiend attack", () => {
    const blades = named(ItemEnrichers.TwinBladesOfAzzinoth, "Twin Blades of Azzinoth", 313, {}, "weapon");
    setDnd5e61Features(true);
    try {
      const changes = blades.effects[0].changes;
      expect(changes.map((change: any) => change.type)).toEqual(["dnd5e.damage.ignore.resistance", "dnd5e.damage.ignore.immunity"]);
      expect(JSON.stringify(changes)).toContain("Fiends");
    } finally {
      setDnd5e61Features(false);
    }
    const left = run(blades, { a: attack(null), b: attack("Restriction: against a Fiend"), c: save() });
    expect([left.b.name, left.c.name]).toEqual(["Against Fiends", "Fel Synchronization"]);
  });

  it("throws each Necrotic Bomb size for its own dice and leaves the family record alone", () => {
    const bomb = (size: string) => named(ItemEnrichers.NecroticBomb, `Necrotic Bomb, ${size}`, 202, {}, "consumable");
    expect(bomb("Basic").activity.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 6, types: ["necrotic"] });
    expect(bomb("Major").activity.data.damage.parts[0]).toMatchObject({ number: 8, denomination: 6 });
    expect(bomb("Basic").activity.data.save.dc.formula).toBe("8 + @abilities.dex.mod + @prof");
    expect(bomb("Moderate").additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 4 });
    expect(bomb("Greater").override).toMatchObject({ spendOwnQuantity: true });
    const root = named(ItemEnrichers.NecroticBomb, "Necrotic Bomb (Varies)", 202, {}, "consumable");
    expect([root.type, root.activity, root.additionalActivities, root.override]).toEqual([null, null, [], null]);
  });

  it("gives each Staff of Light and Shadow state its own resistance", () => {
    const staff = (name: string) => named(ItemEnrichers.StaffOfLightAndShadow, name, 313, {}, "staff");
    const anathema = staff("Staff of Light and Shadow (Anathema)");
    expect(anathema.effects[0].changes[0].value).toBe("necrotic");
    expect(names(anathema)).toEqual(["Shadow Mana"]);
    const benediction = staff("Staff of Light and Shadow (Benediction)");
    expect(benediction.effects[0].changes[0].value).toBe("radiant");
    expect(names(benediction)).toEqual([]);
    expect(staff("Staff of Light and Shadow").effects).toEqual([]);
  });

  it("moves the always-on Fly Speed onto the activity's effect and drops the emptied modifier effect", () => {
    const feather = named(ItemEnrichers.AvianasFeather, "Aviana's Feather", 313);
    expect(effect(feather, "Aviana's Feather: Golden Wings")).toMatchObject({ activityMatch: "Sprout Wings", options: { transfer: false } });
    feather.data.effects = [
      { name: "Aviana's Feather", system: { changes: [{ key: "system.attributes.movement.speeds.fly", value: "80", type: "upgrade" }] } },
      { name: "Aviana's Feather: Golden Wings", system: { changes: [{ key: "system.attributes.movement.speeds.fly", value: "80", type: "upgrade" }] } },
    ];
    feather.override.func({ enricher: feather });
    expect(feather.data.effects.map((e: any) => e.name)).toEqual(["Aviana's Feather: Golden Wings"]);
  });

  it("rolls the Phial's damage reduction and keeps the Mutagen's riders after the last dose", () => {
    const phial = named(ItemEnrichers.PhialOfStoutmilk, "Phial of Stoutmilk", 223, {}, "potion");
    phial.data.effects = [{ name: "Drink", transfer: false, system: { changes: [{ key: "system.abilities.str.value", value: "2", type: "add" }] } }];
    phial.override.func({ enricher: phial });
    // dnd5e evaluates damage modification amounts deterministically, so dice would be 0
    expect(phial.data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.abilities.str.value"]);
    expect(phial.data.effects[0].description).toContain("[[/roll 1d4]]");
    const mutagen = named(ItemEnrichers.IchthyosisMutagen, "Ichthyosis Mutagen", 202, {}, "potion");
    expect(mutagen.type).toBe("enchant");
    expect(mutagen.override).toMatchObject({ spendOwnQuantity: true });
    const rider = mutagen.effects[0];
    expect(rider.changes.map((change: any) => change.key)).toEqual(["system.abilities.dex.save.roll.mode", "system.attributes.ac.min"]);
    // an upgrade keeps a higher floor from another effect
    expect(rider.changes[1]).toMatchObject({ value: "11 + @abilities.dex.mod", type: "upgrade" });
    expect(mutagen.effects[1].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Renewing Skin")]);
  });

  it("casts the Rod's Dominate Monster for 8 hours and ties the Trident's Polymorph to its attack", async () => {
    const cast = (spell: string, item: string) => ({ type: "cast", name: `${spell} (${item})`, activation: { type: "action" }, duration: {}, spell: { uuid: "Compendium.test.spells.Item.x" } });
    const rod = named(ItemEnrichers.RodOfTheSleepwalker, "Rod of the Sleepwalker", 313, {}, "rod");
    rod.data.system.activities = { a: cast("Dominate Monster", "Rod of the Sleepwalker") };
    await rod.cleanup();
    expect(rod.data.system.activities.a.duration).toMatchObject({ value: "8", units: "hour", concentration: true, override: true });
    const trident = named(ItemEnrichers.TridentOfHenchantment, "Trident of Henchantment", 223, {}, "weapon");
    trident.data.system.activities = { a: cast("Polymorph", "Trident of Henchantment") };
    await trident.cleanup();
    expect(trident.data.system.activities.a.activation).toMatchObject({ type: "special", override: true });
  });

  it("caps the Bauble's casts at level 9 and its Replenish at the charges spent, on both rest cards", async () => {
    const bauble = named(ItemEnrichers.BaubleOfTrueBlood, "Bauble of True Blood", 285);
    expect(bauble.activity).toMatchObject({ activationType: "shortRest", data: { consumption: { scaling: { max: "@item.uses.spent" } } } });
    // no Hit Point Die with every charge left
    expect(bauble.activity.data.consumption.targets[0]).toMatchObject({ value: "min(1, @item.uses.spent)", scaling: { mode: "amount", formula: "1" } });
    const [forward] = bauble.additionalActivities;
    expect(forward.init.type).toBe("forward");
    // a forward spends its own consumption, not its target's
    expect(forward.overrides).toMatchObject({ activationType: "longRest", data: { activity: { id: "utilityBauOfTrBl" } } });
    expect(forward.overrides.data.consumption.targets.map((target: any) => target.type)).toEqual(["hitDice", "itemUses"]);
    expect(forward.overrides.noConsumeTargets).toBeUndefined();
    bauble.data.system.activities = { a: { type: "cast", name: "Cure Wounds (Bauble of True Blood)", spell: {} } };
    await bauble.cleanup();
    // a linked spell's highest level is its level plus the maximum, less one
    expect(bauble.data.system.activities.a.consumption.scaling).toEqual({ allowed: true, max: "min(@item.uses.value,9)" });
  });

  it("keeps the rider's Ghostly Stride damage free and drops the bombs' tracking effect", () => {
    const reins = named(ItemEnrichers.InvinciblesReins, "Invincible's Reins", 285);
    expect(reins.activity).toMatchObject({ noConsumeTargets: true, activationType: "special", data: { damage: { parts: [{ number: 1, denomination: 10 }] } } });
    expect(named(ItemEnrichers.NecroticBomb, "Necrotic Bomb, Basic", 202, {}, "consumable").override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
  });

  it("only gives Sulfuras's target the Burning status without AC5e", () => {
    const sulfuras = named(ItemEnrichers.SulfurasHandOfRagnaros, "Sulfuras, Hand of Ragnaros", 313, {}, "weapon");
    expect(sulfuras.effects.map((e: any) => [e.statuses ?? [], e.ac5eOnly ?? false, e.ac5eNever ?? false]))
      .toEqual([[["Burning"], false, true], [[], true, false]]);
  });

  it("keeps the Ebon lens's Constitution loss for the whole attunement", () => {
    const lens = named(ItemEnrichers.EbonFulcrumLens, "Ebon Fulcrum Lens", 202);
    expect(effect(lens, "Ebon Fulcrum Lens: Sapped Life Force").options).toMatchObject({ transfer: true, durationSeconds: null, expiry: null });
    expect(lens.override.uses).toMatchObject({ max: "3", recovery: [] });
  });

  it("has the user make the revival check, and applies Stupor's Unconscious from its own activity", () => {
    const cables = named(ItemEnrichers.GoblinJumperCables, "Goblin Jumper Cables", 285);
    expect(cables.additionalActivities[0].build.targetOverride.affects.type).toBe("self");
    const poison = named(ItemEnrichers.StuporPoison, "Stupor Poison", 202, {}, "consumable");
    expect(names(poison)).toEqual(["Stupor (Failed by 5 or More)"]);
    // linked to the save, Midi-QOL would apply it on any failure
    expect(effect(poison, "Stupor Poison: Stupor (Failed by 5 or More)")).toMatchObject({ activityMatch: "Stupor (Failed by 5 or More)", statuses: ["Unconscious"], daeSpecialDurations: ["isDamaged"] });
    expect(effect(poison, "Stupor Poison: Poisoned").activityTypesMatch).toEqual(["save"]);
    // the follow-up activities outlive the last dose
    expect(poison.override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
    expect(named(ItemEnrichers.SloughingToxin, "Sloughing Toxin", 202, {}, "consumable").override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
  });

  it("spends the shadowed tools' dawn use only on a failure", () => {
    const tools = named(ItemEnrichers.ShadowedThievesTools, "Shadowed Thieves' Tools", 202);
    expect(tools.activity.name).toBe("Shadow Manipulation");
    // free while the use is there, refused once it is spent
    expect(tools.activity.data.consumption.targets[0]).toMatchObject({ type: "itemUses", value: "1 - min(1, @item.uses.value)" });
    expect(tools.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("floors the Ebon lens's Constitution at 1, keeps Summon Fiend's Concentration and the armor's protection", async () => {
    const lens = named(ItemEnrichers.EbonFulcrumLens, "Ebon Fulcrum Lens", 202);
    expect(effect(lens, "Ebon Fulcrum Lens: Sapped Life Force").changes[0]).toMatchObject({ value: "4>=1", type: "subtract" });
    const blades = named(ItemEnrichers.TwinBladesOfAzzinoth, "Twin Blades of Azzinoth", 313, {}, "weapon");
    blades.data.system.activities = { a: { type: "cast", name: "Summon Fiend (Twin Blades of Azzinoth)", spell: {} } };
    await blades.cleanup();
    expect(blades.data.system.activities.a.duration).toMatchObject({ value: "1", units: "minute", concentration: true });
    const armor = named(ItemEnrichers.JudgmentArmor, "Judgment Armor", 313, {}, "armor");
    expect(armor.effects[0]).toMatchObject({ options: { transfer: true } });
    expect(armor.effects[0].ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.attack.disadvantage");
  });

  it("retimes the lantern's, the reeds' and the band's parsed saves", () => {
    const save = (name: string | null, extra: Record<string, any> = {}) => ({ type: "save", name, activation: {}, range: {}, target: {}, duration: {}, effects: [{ _id: "x" }], ...extra });
    const lantern = run(named(ItemEnrichers.LanternOfEmptyLight, "Lantern of Empty Light", 202), {
      a: save("Empty Light of Reverie"), b: save("Empty Light of Death"),
    });
    expect([lantern.a.duration.concentration, lantern.b.duration.concentration]).toEqual([true, false]);
    // Death's DDB link to Reverie's Charmed effect goes
    expect([lantern.a.effects.length, lantern.b.effects]).toEqual([1, []]);
    expect(lantern.b.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const reeds = run(named(ItemEnrichers.TheWhisperingReeds, "The Whispering Reeds", 202), { a: save("Mists of Despair") });
    expect(reeds.a.target.template).toMatchObject({ type: "radius", size: "20" });
    expect(reeds.a.uses).toMatchObject({ max: "1", recovery: [{ period: "dusk" }] });
    const band = run(named(ItemEnrichers.DroversBand, "Drover's Band", 202), {
      a: save(null, { save: { dc: { formula: "13" } } }), b: save(null, { save: { dc: { formula: "18" } } }),
    });
    expect([band.a.name, band.b.name]).toEqual(["Exert Your Will", "Exert Your Will (Devil)"]);
  });

  it("rolls the lash's larger critical die", () => {
    const crit = (name: string) => named(ItemEnrichers.ShauthBlade, name, 202, {}, "weapon").activity.data.damage.critical.bonus;
    expect([crit("Shauth Blade"), crit("Shauth Lash")]).toEqual(["1d4[slashing]", "1d6[slashing]"]);
  });

  it("summons the panther and the staff's broom from the SRD table", () => {
    expect(findSRDItemSummon("Figurine of Wondrous Power (Jeweled Panther)"))
      .toMatchObject({ activityName: "Become Panther", reuseDays: 2, profiles: [{ creature: "Panther" }] });
    const panther = named(ItemEnrichers.JeweledPantherFigurine, "Figurine of Wondrous Power (Jeweled Panther)", 313);
    expect(panther.activity).toMatchObject({ name: "Become Panther", data: { creatureSizes: ["lg"] } });
    expect(findSRDItemSummon("Swansong Staff")).toMatchObject({ placement: "additional", profiles: [{ creature: "Animated Broom" }] });
    const [animate] = named(ItemEnrichers.SwansongStaff, "Swansong Staff", 223, {}, "weapon").additionalActivities;
    expect(animate.build.activationOverride.type).toBe("special");
    expect(animate.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "day" }] } } });
    const armor = named(ItemEnrichers.PartridgeArmor, "Partridge Armor (Leather)", 223, {}, "armor");
    expect(armor.override.uses).toMatchObject({ max: "2", recovery: [{ period: "day", type: "recoverAll" }] });
    expect(armor.activity).toMatchObject({ activationType: "reaction", addItemConsume: true });
  });

});
