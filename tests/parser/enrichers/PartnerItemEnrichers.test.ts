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
  // no items compendium here: Life-Steal's cleanup only moves its Drink off
  CompendiumHelper: { getCompendiumType: () => undefined },
  DDBCompendiumFolders: class {},
  DDBItemImporter: class {},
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

describe("small partner books item pass, third set (2026-12-06)", () => {

  const attack = (name: string | null) => ({ type: "attack", name, damage: { parts: [] }, duration: { units: "spec" } });
  const run = (enricher: any, activities: Record<string, any>) => {
    enricher.data.system.activities = activities;
    enricher.override.func({ enricher });
    return enricher.data.system.activities;
  };

  it("reads each feather robe's benefit from its name and leaves the family record's activity alone", () => {
    const robe = (feather: string) => named(ItemEnrichers.FeatherRobe, `${feather} Feather Robe`, 158, {}, "armor");
    expect(["Gallus", "Luma", "Raptor", "Strig"].map((feather) => robe(feather).activity.name))
      .toEqual(["Second Ally", "Repeat the Save", "Raptor's Dive", "Night's Vigor"]);
    expect([robe("Raptor").type, robe("Strig").type, robe("Corvum").activity]).toEqual(["damage", "heal", null]);
    expect(robe("Luma").activity.data.uses).toMatchObject({ max: "3", recovery: [{ period: "day" }] });
    const root = named(ItemEnrichers.FeatherRobe, "Feather Robe", 158, {}, "armor");
    expect(root.activity).toBeNull();
    // the save bonus on every robe; the two score choices start disabled
    expect(root.effects.map((e: any) => [e.name, e.options.disabled ?? false])).toEqual([
      ["Feather Robe", false],
      ["Feather Robe: Intelligence 22", true],
      ["Feather Robe: Charisma 22", true],
    ]);
  });

  it("summons the inks' tattoo up to the rarity's Challenge Rating and keeps the spent potion", () => {
    const cr = (name: string) => named(ItemEnrichers.AnimatedInks, name, 228, {}, "potion").additionalActivities[0].overrides.data.profiles[0].cr;
    expect(["Animated Inks (Uncommon)", "Animated Inks (Rare)", "Animated Inks (Very Rare)", "Animated Inks"].map(cr))
      .toEqual(["1", "3", "7", "1"]);
    const inks = named(ItemEnrichers.AnimatedInks, "Animated Inks (Rare)", 228, {}, "potion");
    expect(inks.additionalActivities[0].overrides.data.summon).toEqual({ mode: "cr", prompt: true });
    expect(inks.override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
  });

  it("gates the jerkin's AC bonus on wearing no armor and gives each collar its bonus", () => {
    const jerkin = () => named(ItemEnrichers.LeatherJerkin, "Leather Jerkin +2", 228, {}, "armor").effects[0].changes[0];
    const original = (globalThis as any).game.system;
    const spy = vi.spyOn(foundry.utils, "isNewerVersion").mockImplementation((next, current) =>
      String(next).localeCompare(String(current), undefined, { numeric: true }) > 0);
    try {
      (globalThis as any).game.system = { ...(original ?? {}), version: "6.0.6" };
      expect(jerkin()).toMatchObject({ key: "system.attributes.ac.bonus", value: "2" });
      expect(jerkin().conditions).toBeUndefined();
      (globalThis as any).game.system = { ...(original ?? {}), version: "6.1.0" };
      expect(jerkin().conditions).toContain("equippedArmor");
    } finally {
      (globalThis as any).game.system = original;
      spy.mockRestore();
    }
    const spiked = named(ItemEnrichers.SpikedCollar, "Spiked Collar +3", 228).effects[0].changes;
    expect(spiked.map((change: any) => [change.key, change.value])).toEqual([
      ["system.rolls.attack.mwak.bonus", "+3"], ["system.rolls.damage.mwak.bonus", "+3"],
      ["system.rolls.attack.rwak.bonus", "+3"], ["system.rolls.damage.rwak.bonus", "+3"],
    ]);
    const studded = named(ItemEnrichers.StuddedCollar, "Studded Collar", 228).effects[0].changes;
    expect(studded.every((change: any) => change.value === "+1")).toBe(true);
    // a character carrying the collar for its companion gains nothing
    for (const change of [...spiked, ...studded]) {
      expect(JSON.parse(change.conditions)).toEqual({ k: "details.type.value", o: "exact", v: "beast" });
    }
  });

  it("keeps your own Hit Points and creature type in the talons' Cat form", () => {
    const talons = named(ItemEnrichers.FergusonsTalons, "Ferguson's Talons", 228, {}, "weapon");
    const form = talons.additionalActivities.find((activity: any) => activity.init?.name === "Feline Form");
    expect(form.overrides.data.settings.keep).toEqual(expect.arrayContaining(["hp", "type"]));
    expect(form.overrides.data.profiles[0].name).toBe("Cat#4775808");
  });

  it("offers the Corvum robe's and the squall talons' conditional Advantage as AC5e opt-ins", () => {
    const corvum = effect(named(ItemEnrichers.FeatherRobe, "Corvum Feather Robe", 158, {}, "armor"), "Feather Robe");
    expect(corvum.ac5eChanges[0].value).toContain("combat.round === 1 && combat.turn < opponentActor.combatTurn");
    expect(corvum.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.advantage" });
    // spell attacks made from feature activities too, which AC5e's isSpell misses
    expect(corvum.ac5eChanges[0].value).toMatch(/^optin; \(actionType\.msak \|\| actionType\.rsak\) && /);
    expect(effect(named(ItemEnrichers.FeatherRobe, "Luma Feather Robe", 158, {}, "armor"), "Feather Robe").ac5eChanges).toEqual([]);
    const talons = named(ItemEnrichers.TalonsOfTheSquall, "Talons of the Squall", 158).effects;
    expect(talons.map((e: any) => [e.ac5eOnly ?? false, e.options.disabled ?? false])).toEqual([[true, false], [false, true], [true, false], [false, true]]);
    expect(talons[2].ac5eChanges[0].value).toContain("ability.str || ability.dex");
  });

  it("scales the charge attacks' damage with the charges they spend", () => {
    const fangs = named(ItemEnrichers.FangsOfGuile, "Fangs of Guile", 158);
    const ring = named(ItemEnrichers.RingOfTheSkyHunter, "Ring of the Sky Hunter", 158);
    for (const [enricher, max] of [[fangs, "3"], [ring, "3"]] as const) {
      expect(enricher.activity).toMatchObject({
        flatAttack: "7", addItemConsume: true, itemConsumeValue: "1", addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: max,
      });
      expect(enricher.activity.data.attack.ability).toBe("none");
    }
    expect(fangs.activity.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 6, scaling: { number: 3 } });
    expect(ring.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1d3" }] });
    expect(effect(ring, "Ring of the Sky Hunter: Raised")).toMatchObject({ activityMatch: "Raising Talons", statuses: ["Grappled"] });
  });

  it("names or removes DDB's restricted attacks", () => {
    const mashers = named(ItemEnrichers.MageMashers, "Mage Mashers", 228, {}, "weapon");
    expect(mashers.activity.additionalDamageIncludeBase).toBe(true);
    const left = run(mashers, { a: attack(null), b: attack("Restriction: to creatures that can cast at least one spell") });
    expect([left.a.name, left.b.name, left.b.duration.units]).toEqual([null, "Against Spellcasters", "inst"]);
    // any damaging hit can break Concentration, so the rider rides both attacks
    expect(mashers.effects.map((e: any) => [e.activityTypesMatch, e.ac5eOnly ?? false])).toEqual([[["attack"], true], [["attack"], false]]);
    const punters = named(ItemEnrichers.PunchdrunkPunters, "Punchdrunk Punters (Hand Claws)", 228, {}, "weapon");
    expect(Object.keys(run(punters, { a: attack(null), b: attack("Restriction: Release Toxins") }))).toEqual(["a"]);
    // the scaling counts Toxin Points, spending nothing
    expect(punters.additionalActivities[0].overrides.data.consumption).toEqual({ targets: [], scaling: { allowed: true, max: "10" } });
  });

  it("rolls the Shroud's years in its failure effects and refuses the step once its dusk use is spent", () => {
    const shroud = named(ItemEnrichers.ShroudOfEnding, "Shroud of Ending", 158);
    expect(shroud.activity.data.roll).toBeUndefined();
    expect(effect(shroud, "Shroud of Ending: Sudden Aging").options.description).toContain("[[/roll 5d10]]");
    expect(effect(shroud, "Shroud of Ending: Hastened").options.description).toContain("[[/roll 6d10]]");
    expect(names(shroud)).toEqual(["Hasten the Sunset", "Step of the Night's Shadow", "Night's Shadow"]);
    const [, step, roll] = shroud.additionalActivities;
    expect(step.overrides.data.consumption.targets[0]).toMatchObject({ type: "activityUses", value: "1 - min(1, @activity.uses.value)" });
    expect(step.overrides.data.roll).toBeUndefined();
    expect(roll.overrides.data.roll).toMatchObject({ formula: "1d6" });
  });

  it("fixes the saves, rolls and expiries dnd5e would mishandle", () => {
    expect(named(ItemEnrichers.GlowingEmber, "Glowing Ember", 158).activity.data.damage).toEqual({ onSave: "half" });
    // dnd5e keeps the larger temporary pool, so the medallion's d6 is added before applying
    const medallion = named(ItemEnrichers.MedallionOfMettle, "Medallion of Mettle", 228);
    expect([medallion.type, medallion.activity.data.roll.formula]).toEqual(["utility", "1d6"]);
    expect(effect(named(ItemEnrichers.SlimeforgedBlade, "Slimeforged Blade", 158, {}, "weapon"), "Slimeforged Blade: Paralyzed").options)
      .toMatchObject({ expiry: "targetEnd" });
    // attacks skip the default attunement gate
    for (const [Enricher, name] of [[ItemEnrichers.FangsOfGuile, "Fangs of Guile"], [ItemEnrichers.RingOfTheSkyHunter, "Ring of the Sky Hunter"]] as const) {
      expect(named(Enricher, name, 158).activity.data.visibility).toEqual({ requireMagic: true });
    }
  });

  it("lowers the lantern's hood without lighting an unlit lantern, and makes the whistles reusable opt-ins", () => {
    const hood = effect(named(ItemEnrichers.TravelersLantern, "Lantern, Traveler's", 158), "Traveler's Lantern: Hood Lowered");
    expect(hood.changes.map((change: any) => [change.key, change.type, change.value])).toEqual([
      ["token.light.bright", "downgrade", "0"], ["token.light.dim", "downgrade", "5"],
    ]);
    const dimmed = effect(named(ItemEnrichers.FlameOfIngenuity, "Flame of Ingenuity", 158), "Flame of Ingenuity: Dimmed");
    expect(dimmed.tokenChanges.map((change: any) => change.type)).toEqual(["downgrade", "downgrade"]);
    const freedom = named(ItemEnrichers.WhistleOfFreedom, "Whistle of Freedom", 158).effects;
    expect(freedom[0].ac5eChanges[0].value).toMatch(/^optin; usesCount=1;/);
    expect(freedom[1]).toMatchObject({ ac5eNever: true, daeSpecialDurations: ["isSave"] });
    const beast = named(ItemEnrichers.BeastWhistle, "Beast Whistle", 158).activity;
    expect([beast.noConsumeTargets, beast.noTemplate, beast.data.duration.units, beast.data.range.units]).toEqual([true, true, "inst", "self"]);
  });

  it("casts the pebble's Commune with Nature as an action, recovering at dawn", async () => {
    const pebble = named(ItemEnrichers.PathfindersPebble, "Pathfinder's Pebble", 158);
    pebble.data.system.activities = {
      a: { type: "cast", name: "Commune with Nature (Pathfinder's Pebble)", activation: {}, uses: { max: "1", recovery: [{ period: "day", type: "recoverAll" }] }, spell: {} },
    };
    await pebble.cleanup();
    expect(pebble.data.system.activities.a.activation).toMatchObject({ type: "action", value: 1, override: true });
    expect(pebble.data.system.activities.a.uses.recovery).toEqual([{ period: "dawn", type: "recoverAll", formula: "" }]);
  });

  it("spends the tap's chosen Hit Point Die, holds the talons' grapple a round per charge and fails the cursed checks", () => {
    const tap = named(ItemEnrichers.YggdrasilsTap, "Yggdrasil's Tap", 228, {}, "weapon");
    expect(names(tap)).toEqual(["Tap (Smallest Die)", "Tap (Largest Die)", "Tap: Regain Hit Points"]);
    expect(tap.additionalActivities.slice(0, 2).map((activity: any) => activity.overrides.additionalConsumptionTargets[0].target)).toEqual(["smallest", "largest"]);
    expect(tap.additionalActivities[0].build.damageParts[0].custom).toEqual({ enabled: true, formula: "@consumed.hd" });
    // itemProperty makes the activity free unless told otherwise, which would drop the die
    expect(tap.additionalActivities[0].overrides.noConsumeTargets).toBe(false);
    expect(tap.additionalActivities[0].overrides.data.damage.critical).toEqual({ allow: false });
    const raise = named(ItemEnrichers.RingOfTheSkyHunter, "Ring of the Sky Hunter", 158).additionalActivities[0];
    expect(raise.overrides.data.duration).toMatchObject({ value: "@scaling", units: "round" });
    const hastened = effect(named(ItemEnrichers.ShroudOfEnding, "Shroud of Ending", 158), "Shroud of Ending: Hastened");
    expect(hastened.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.check.fail", value: "ability.str || ability.dex" });
  });

  it("forwards the potion's long rest to Wake Rested and offers one injury or feast at a time", () => {
    const [wake, forward] = named(ItemEnrichers.PotionOfRest, "Potion of Rest", 158, {}, "potion").additionalActivities;
    expect(forward.overrides.data.activity.id).toBe(wake.init.id);
    const maim = named(ItemEnrichers.Bonebreakers, "Bonebreakers", 228, {}, "weapon");
    expect(maim.additionalActivities[0].overrides.data.midiProperties).toEqual({ chooseEffects: true });
    expect(maim.effects.filter((e: any) => e.activityMatch === "Maim")).toHaveLength(4);
    const band = named(ItemEnrichers.BandOfFruitfulness, "Band of Fruitfulness", 158);
    expect(band.additionalActivities.find((activity: any) => activity.init?.name === "Feast Benefits").overrides.data.midiProperties).toEqual({ chooseEffects: true });
  });

  it("lets the boarding axe deal slashing or piercing", () => {
    const axe = named(ItemEnrichers.BoardingAxe, "Boarding Axe", 158, {}, "weapon");
    axe.override.func({ enricher: axe });
    expect(axe.data.system.damage.base.types).toEqual(["slashing", "piercing"]);
  });

  it("lasts the vitae's drink a week and describes only the applied effect", () => {
    const vitae = named(ItemEnrichers.KindredVitae, "Kindred Vitae", 284, {}, "potion");
    expect(vitae.activity.data.duration).toMatchObject({ value: "7", units: "day" });
    expect(vitae.additionalActivities[0].build.healingPart).toMatchObject({ number: 2, denomination: 6, types: ["temphp"] });
    vitae.data.effects = [{ name: "Kindred Vitae", transfer: true }, { name: "Kindred Vitae", transfer: false }];
    vitae.override.func({ enricher: vitae });
    expect(vitae.data.effects.map((e: any) => Boolean(e.description))).toEqual([false, true]);
    expect(vitae.override).toMatchObject({ spendOwnQuantity: true, trackingEffect: false });
  });

  it("knocks out on the club's critical hit until the target takes damage", () => {
    const club = named(ItemEnrichers.ClubOfUnconsciousness, "Greatclub of Unconsciousness", 228, {}, "weapon");
    expect(names(club)).toEqual(["Critical Hit: Knockout"]);
    expect(effect(club, "Club of Unconsciousness: Unconscious"))
      .toMatchObject({ activityMatch: "Critical Hit: Knockout", statuses: ["Unconscious"], daeSpecialDurations: ["isDamaged"] });
  });

});

describe("small partner books item pass, fourth set (2026-12-06)", () => {

  const tiers = (Enricher: TEnricher, names: string[], read: (enricher: any) => any, parsingType = "wondrous") =>
    names.map((name) => read(named(Enricher, name, 162, {}, parsingType)));

  it("reads each tiered record's numbers from its rarity, the unsuffixed record as the lowest tier", () => {
    const crown = ["Shard Crown (Rare)", "Shard Crown (Very Rare)", "Shard Crown (Legendary)", "Shard Crown"];
    expect(tiers(ItemEnrichers.ShardCrown, crown, (e) => e.override.uses.max)).toEqual(["5", "8", "12", "5"]);
    expect(tiers(ItemEnrichers.ShardCrown, crown, (e) => e.activity.data.save.dc.formula)).toEqual(["15", "16", "17", "15"]);
    expect(tiers(ItemEnrichers.ShardCrown, crown, (e) => names(e).includes("Crown of Shards"))).toEqual([false, false, true, false]);
    // the Legendary crown's shard damage stays off Bloodbend
    expect(named(ItemEnrichers.ShardCrown, "Shard Crown (Legendary)", 162).activity.data.damage).toEqual({ onSave: "none", parts: [] });
    const embrace = ["Broodmother's Embrace (Rare)", "Broodmother's Embrace (Very Rare)", "Broodmother's Embrace (Legendary)", "Broodmother's Embrace"];
    expect(tiers(ItemEnrichers.BroodmothersEmbrace, embrace, (e) => e.activity.flatAttack)).toEqual(["7", "8", "9", "7"]);
    const hammer = ["Hammer Time (Uncommon Club)", "Hammer Time (Very Rare Maul)", "Hammer Time"];
    expect(tiers(ItemEnrichers.HammerTime, hammer, (e) => e.override.uses.max, "weapon")).toEqual(["3", "7", "3"]);
  });

  it("gives each meal its AC5e damage bonus by rarity and feeds up to four creatures for 8 hours", () => {
    const ramen = (name: string) => effect(named(ItemEnrichers.AbolethRamen, name, 162, {}, "consumable"), "Aboleth Ramen: Meal");
    expect(ramen("Aboleth Ramen (Legendary)").ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.damage.bonus", value: "bonus=4[psychic]; oncePerTurn; hasAttack; name=Aboleth Ramen",
    });
    expect(ramen("Aboleth Ramen").ac5eChanges[0].value).toMatch(/^bonus=1\[psychic\]/);
    expect(ramen("Aboleth Ramen (Rare)").options.transfer).toBe(false);
    const eat = named(ItemEnrichers.JelloShot, "Jello Shot (Rare)", 162, {}, "consumable").activity;
    expect([eat.name, eat.activationType, eat.activationValue, eat.targetCount, eat.data.duration.value]).toEqual(["Eat", "minute", 10, "4", "8"]);
    const jello = effect(named(ItemEnrichers.JelloShot, "Jello Shot (Rare)", 162, {}, "consumable"), "Jello Shot: Meal");
    expect(jello.ac5eChanges[0].value).toContain("opponentActor.details.type.value === 'ooze'");
    expect(effect(named(ItemEnrichers.Dumpleyengs, "Dumpleyengs (Uncommon)", 162, {}, "consumable"), "Dumpleyengs: Meal").ac5eChanges[0].value)
      .toMatch(/^optin; /);
  });

  it("transforms the cowl into its wolf and summons the skull's ooze by name", () => {
    const wolf = (name: string) => named(ItemEnrichers.SnowWolfCowl, name, 162).additionalActivities[0].overrides.data;
    expect(["Snow Wolf Cowl (Uncommon)", "Snow Wolf Cowl (Rare)", "Snow Wolf Cowl (Very Rare)", "Snow Wolf Cowl"].map((name) => wolf(name).profiles[0].name))
      .toEqual(["Dire Wolf#16841", "Winter Wolf#17061", "Winter Wolf#17061", "Winter Wolf#17061"]);
    expect(wolf("Snow Wolf Cowl (Rare)").uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const ooze = (name: string) => named(ItemEnrichers.SlimeInASkull, name, 162).activity.data.profiles[0].name;
    expect(["Slime-in-a-Skull (Uncommon)", "Slime-in-a-Skull (Very Rare)", "Slime-in-a-Skull"].map(ooze))
      .toEqual(["Saddle Slime", "Wyrmskull Ooze", "Saddle Slime"]);
  });

  it("keeps the family weapons' attacks, hides the attunement activities and drops the root's stray primary", () => {
    const cruel = named(ItemEnrichers.WeaponOfCruelty, "Weapon of Cruelty (Dagger)", 227, {}, "weapon");
    expect(cruel.stopDefaultActivity).toBe(false);
    expect(named(ItemEnrichers.WeaponOfCruelty, "Weapon of Cruelty", 227).stopDefaultActivity).toBe(true);
    expect(effect(cruel, "Insulted").ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.d20.disadvantage" });
    expect(effect(cruel, "Insulted").ac5eChanges[0].value).toContain("usesCount=1");
    const haem = named(ItemEnrichers.Haemstrike, "Haemstrike Maul (Very Rare)", 162, {}, "weapon");
    expect(names(haem)).toEqual(expect.arrayContaining(["Attraction", "Magnetic Shockwave", "Dragon's Roar"]));
    expect(names(named(ItemEnrichers.Haemstrike, "Haemstrike Maul (Uncommon)", 162, {}, "weapon"))).not.toContain("Magnetic Shockwave");
    const gated = haem.additionalActivities.filter((activity: any) => activity.overrides?.data?.visibility?.requireAttunement);
    expect(gated.length).toBeGreaterThan(0);
    // the roar's Frightened exists only where the roar does
    expect(effect(haem, "Frightened")).toMatchObject({ activityMatch: "Dragon's Roar", statuses: ["Frightened"] });
    expect(effect(named(ItemEnrichers.Haemstrike, "Haemstrike Maul (Rare)", 162, {}, "weapon"), "Frightened")).toBeUndefined();
  });

  it("sets the pools DDB's payload has no limited use for", () => {
    const pool = (Enricher: TEnricher, name: string, sourceId: number, parsingType = "wondrous") => {
      const { uses } = named(Enricher, name, sourceId, {}, parsingType).override;
      return [uses.max, uses.recovery.map((recovery: any) => recovery.period)];
    };
    expect(pool(ItemEnrichers.WeaponOfFloating, "Weapon of Floating (Longsword)", 227, "weapon")).toEqual(["1", ["lr"]]);
    expect(pool(ItemEnrichers.BarbarianInABox, "Barbarian in a Box", 227)).toEqual(["2", ["day"]]);
    expect(pool(ItemEnrichers.TimeSplitter, "Time Splitter (Rare Greataxe)", 162, "weapon")).toEqual(["9", ["dawn"]]);
    expect(pool(ItemEnrichers.RobesOfBeaureve, "Robes of Beaurêve (Legendary)", 162)).toEqual(["9", ["dawn"]]);
  });

  it("fixes the per-tier numbers and expiries the first review caught", () => {
    expect(tiers(ItemEnrichers.Breastplank, ["Breastplank (Uncommon Plate)", "Breastplank (Rare Plate)", "Breastplank (Very Rare Plate)"],
      (e) => e.additionalActivities[0].build.damageParts[0].denomination, "armor")).toEqual([10, 12, 12]);
    const ferrous = (name: string) => effect(named(ItemEnrichers.Haemstrike, name, 162, {}, "weapon"), "Haemstrike: Ferrous Target");
    expect(["Haemstrike Mace (Uncommon)", "Haemstrike Mace (Rare)", "Haemstrike Mace (Very Rare)"].map((name) => ferrous(name).ac5eChanges[0].value.match(/bonus=(\d)/)[1]))
      .toEqual(["2", "2", "1"]);
    expect(ferrous("Haemstrike Mace (Rare)").ac5eChanges[1].value).toContain("&& hasAttack");
    expect(ferrous("Haemstrike Mace (Rare)").options).toMatchObject({ durationSeconds: null, expiry: null });
    expect(effect(named(ItemEnrichers.MagnetiteCurry, "Magnetite Curry (Rare)", 162, {}, "consumable"), "Magnetite Curry: Meal").options.expiry).toBeNull();
    const tome = (name: string) => named(ItemEnrichers.SpelleaterTome, name, 162).additionalActivities[0].overrides.addConsumptionScalingMax;
    expect(["Spelleater Tome (Uncommon)", "Spelleater Tome (Rare)", "Spelleater Tome"].map(tome)).toEqual(["2", "5", "2"]);
  });

  it("places the luggage's black tentacles as a region that fires the save", () => {
    const luggage = named(ItemEnrichers.AstralLuggage, "Astral Luggage (Very Rare)", 162);
    expect(luggage.type).toBe("utility");
    expect(luggage.activity.data.behaviors.map((behavior: any) => behavior.type)).toHaveLength(2);
    expect(luggage.activity.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(names(luggage).slice(0, 3)).toEqual(["Ebony Clasp: Tentacles", "Ebony Clasp: Crushed", "Escape Check"]);
    expect(effect(luggage, "Restrained")).toMatchObject({ activityMatch: "Ebony Clasp: Tentacles" });
    expect(names(named(ItemEnrichers.AstralLuggage, "Astral Luggage (Uncommon)", 162))).toHaveLength(3);
  });

  it("keeps the second review's fixes: the GM's secret roll, the proficiency terms and the robe's resistances", () => {
    const dilation = named(ItemEnrichers.TimeSplitter, "Time Splitter (Rare Handaxe)", 162, {}, "weapon").additionalActivities[1];
    expect(dilation.overrides.data.roll).toBeUndefined();
    expect(dilation.build.activationOverride.condition).toContain("1d4 + 1");
    const guide = named(ItemEnrichers.HelianasGuideToMonsterHunting, "Heliana's Guide to Monster Hunting", 162);
    guide.override.func({ enricher: guide });
    expect(guide.data.system.proficient).toBe(0);
    for (const [Enricher, name] of [[ItemEnrichers.Nunchaku, "Nunchaku"], [ItemEnrichers.Twinblade, "Twinblade"]] as const) {
      expect(named(Enricher, name, 162, {}, "weapon").additionalActivities[0].build.checkOverride.bonus).toBe("@item.prof.flat");
    }
    const incorporeal = effect(named(ItemEnrichers.RobesOfBeaureve, "Robes of Beaurêve (Rare)", 162), "Incorporeal");
    expect(incorporeal.changes.map((change: any) => change.key)).not.toContain("system.traits.dr.bypasses");
    expect(effect(named(ItemEnrichers.AstralLuggage, "Astral Luggage", 162), "Restrained").options).toMatchObject({ durationSeconds: null, expiry: null });
  });

});

describe("small partner books item pass, fifth set (2026-12-06)", () => {

  const tiers = (Enricher: TEnricher, names: string[], read: (enricher: any) => any, parsingType = "wondrous", definition: Record<string, any> = {}) =>
    names.map((name) => read(named(Enricher, name, 224, definition, parsingType)));

  it("reads a family whose text describes another tier as its base item at that tier", () => {
    const bokken = ["Bonze's Bokken, Wind Ripper Rapier (Uncommon)", "Bonze's Bokken, Wind Ripper Rapier (Rare)",
      "Bonze's Bokken, Wind Ripper Rapier (Very Rare)", "Bonze's Bokken, Wind Ripper Rapier (Legendary)", "Bonze's Bokken, Wind Ripper"];
    expect(tiers(ItemEnrichers.BonzesBokkenWindRipper, bokken, (e) => {
      const part = e.additionalActivities[0].build.damageParts[0];
      return `${part.number}d${part.denomination}`;
    }, "weapon")).toEqual(["1d8", "1d10", "1d12", "2d8", "1d10"]);
    expect(tiers(ItemEnrichers.BonzesBokkenWindRipper, bokken, (e) => names(e).includes("Gust Rider"), "weapon"))
      .toEqual([false, true, true, true, true]);
    expect(tiers(ItemEnrichers.BonzesBokkenWindRipper, bokken, (e) => names(e).includes("Fly"), "weapon"))
      .toEqual([false, false, false, true, false]);
    const symbiote = ["Viscous Symbiote (Rare)", "Viscous Symbiote (Very Rare)", "Viscous Symbiote (Legendary)", "Viscous Symbiote"];
    expect(tiers(ItemEnrichers.ViscousSymbiote, symbiote, names)).toEqual([[], ["Claws"], ["Claws", "Mask", "Reactive Tentacles"], []]);
  });

  it("keeps the bokken's own swing a weapon attack beside the spell-attack wind rip", () => {
    const bokken = named(ItemEnrichers.BonzesBokkenWindRipper, "Bonze's Bokken, Wind Ripper Longsword (Rare)", 224, {}, "weapon");
    expect(bokken.activity.data.attack.type).toEqual({ value: "melee", classification: "weapon" });
    expect(bokken.activity.data.damage.parts).toEqual([]);
    expect(bokken.additionalActivities[0].overrides.data.attack.type.classification).toBe("spell");
  });

  it("gives the sunwing bow's attunement activities only to the records that print them", () => {
    const definition = {
      damage: { diceCount: 1, diceValue: 8 },
      range: 150,
      longRange: 600,
      grantedModifiers: [{ type: "bonus", subType: "magic", value: 3 }],
      description: "<p>OA: Solar Beam. A DC 16 Dexterity saving throw, a failure taking 6d8 radiant damage.</p>",
    };
    const bow = named(ItemEnrichers.SunwingBow, "Sunwing Longbow (Very Rare)", 224, definition, "weapon");
    expect(names(bow)).toEqual(["Sunshot", "Solar Beam", "Daylight"]);
    expect(bow.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 8, bonus: "@mod + 3", types: ["radiant"] });
    expect(bow.additionalActivities[1].build.saveOverride.dc.formula).toBe("16");
    expect(bow.additionalActivities.slice(1).map((activity: any) => activity.overrides.data.visibility?.requireAttunement)).toEqual([true, true]);
    const uncommon = named(ItemEnrichers.SunwingBow, "Sunwing Longbow (Uncommon)", 224, { ...definition, description: "<p>Sunshot.</p>" }, "weapon");
    expect(names(uncommon)).toEqual(["Sunshot"]);
    expect(names(named(ItemEnrichers.SunwingBow, "Sunwing Bow", 224, { description: definition.description }))).toEqual(["Solar Beam"]);
  });

  it("grows the flaymefrower's breath area with extra charges and keeps its saves instantaneous", () => {
    const thrower = named(ItemEnrichers.KobboldFlaymefrower, "Kobbold Flaymefrower (Uncommon)", 224);
    expect(names(thrower)).toEqual(["Dragon's Breath (Cone)", "Dragon's Breath (Line)", "Backfire"]);
    expect(thrower.additionalActivities[0].overrides).toMatchObject({ itemConsumeValue: "1", addConsumptionScalingMax: "4" });
    expect(thrower.additionalActivities[0].build.damageParts[0].scaling.mode).toBe("none");
    expect(thrower.additionalActivities[1].build.targetOverride.template.size).toBe("20 + 20 * @scaling.increase");
    for (const activity of thrower.additionalActivities) {
      expect(activity.overrides.data.duration).toMatchObject({ units: "inst", override: true });
    }
    expect(thrower.additionalActivities[2].overrides.addItemConsume).toBe(false);
  });

  it("sets the pools DDB's payload has no limited use for", () => {
    const pool = (Enricher: TEnricher, name: string, parsingType = "wondrous") => {
      const { uses } = named(Enricher, name, 224, {}, parsingType).override;
      return [uses.max, uses.recovery.map((recovery: any) => recovery.period)];
    };
    expect(pool(ItemEnrichers.AmanitaRotgut, "Amanita Rotgut")).toEqual(["1", []]);
    // eaten from the stack, kept at quantity 0 for the later save and Clarity
    expect(named(ItemEnrichers.PsilocybinKwikitrippiae, "Psilocybin Kwikitrippiae", 224).override).toEqual({ spendOwnQuantity: true });
    expect(pool(ItemEnrichers.RagingHenbane, "Raging Henbane")).toEqual(["1", []]);
    expect(pool(ItemEnrichers.EyeOfTheTiger, "Eye of the Tiger (Very Rare)")).toEqual(["6", ["dawn"]]);
    expect(pool(ItemEnrichers.EyeOfTheTiger, "Eye of the Tiger")).toEqual(["5", ["dawn"]]);
    expect(pool(ItemEnrichers.Felinobelix, "Felinobelix (Legendary)")).toEqual(["6", ["dawn"]]);
    expect(pool(ItemEnrichers.Felinobelix, "Felinobelix")).toEqual(["3", ["dawn"]]);
    expect(pool(ItemEnrichers.KobboldFlaymefrower, "Kobbold Flaymefrower")).toEqual(["12", []]);
  });

  it("summons the attuner's devil by level from the SRD table", () => {
    const felinobelix = named(ItemEnrichers.Felinobelix, "Felinobelix (Rare)", 224);
    expect(felinobelix.type).toBe("summon");
    expect(felinobelix.activity.profileKeys.map((profile: any) => [profile.level.min, profile.level.max])).toEqual([[1, 4], [5, 8], [9, 12], [13, 16], [17, 20]]);
    expect(felinobelix.activity.summons.match.disposition).toBe(false);
    // DDB files the book under the 2024 rules
    expect(felinobelix.activity.profileKeys[4].name).toBe("SRDCreaturePitFiend2024");
    expect(names(felinobelix)).toEqual(["Reroll"]);
    expect(names(named(ItemEnrichers.Felinobelix, "Felinobelix (Legendary)", 224))).toEqual(["Reroll", "Reroll Another"]);
  });

  it("holds the splinterspray's own charges on its activity beside the magazine", () => {
    const bow = (name: string) => named(ItemEnrichers.SplintersprayTommybow, name, 224, {}, "weapon").additionalActivities[0];
    expect(["Splinterspray Hand Tommybow (Uncommon)", "Splinterspray Hand Tommybow (Rare)", "Splinterspray Hand Tommybow (Very Rare)"]
      .map((name) => [bow(name).overrides.data.uses.max, bow(name).build.damageParts[0].number])).toEqual([["6", 2], ["9", 3], ["12", 4]]);
    const rare = named(ItemEnrichers.SplintersprayTommybow, "Splinterspray Hand Tommybow (Rare)", 224, {}, "weapon").additionalActivities;
    expect(rare[1].init.name).toBe("Splinterspray: Second Target");
    expect(rare[1].build.damageParts[0].number).toBe(3);
    expect(rare[1].overrides).toMatchObject({ noConsumeTargets: true, addItemConsume: false, addActivityConsume: false });
    expect(rare.map((activity: any) => activity.overrides.data.range.override)).toEqual([false, false]);
  });

  it("keeps the first review's fixes: wind rip's ability, attunement gates and the tier dice", () => {
    const bokken = (name: string) => named(ItemEnrichers.BonzesBokkenWindRipper, name, 224, {}, "weapon").additionalActivities[0].overrides.data;
    expect(bokken("Bonze's Bokken, Wind Ripper Rapier (Rare)").attack.ability).toBe("dex");
    expect(bokken("Bonze's Bokken, Wind Ripper Greatsword (Rare)").attack.ability).toBe("str");
    expect(bokken("Bonze's Bokken, Wind Ripper Greatsword (Rare)").visibility.requireMagic).toBe(true);
    const vines = named(ItemEnrichers.OvergrownBarkshield, "Overgrown Barkshield (Rare)", 224).additionalActivities[0];
    expect(vines.overrides.data.visibility.requireMagic).toBe(true);
    const tentacles = named(ItemEnrichers.ViscousSymbiote, "Viscous Symbiote (Legendary)", 224).additionalActivities[2];
    expect(tentacles.overrides.data.visibility.requireMagic).toBe(true);
    const claws = effect(named(ItemEnrichers.ViscousSymbiote, "Viscous Symbiote (Very Rare)", 224), "Claws");
    expect(claws.changes.find((change: any) => change.key === "system.damage.base.custom.formula").value).toBe("2d4 + @mod");
    expect(claws.changes.find((change: any) => change.key === "activities[attack].attack.ability").value).toBe("str");
    const desiccated = (name: string) => effect(named(ItemEnrichers.TailsEnd, name, 224, {}, "weapon"), "Desiccated").ac5eChanges[0].value;
    expect(desiccated("Tail's End Longsword (Rare)")).toMatch(/^bonus=1d4\[slashing\]/);
    expect(desiccated("Tail's End Longsword (Very Rare)")).toMatch(/^bonus=1d8\[slashing\]/);
    expect(desiccated("Tail's End Longsword (Rare)")).toContain("hasAttack && (damageTypes.bludgeoning || damageTypes.force || damageTypes.piercing || damageTypes.slashing || damageTypes.thunder)");
    const tiger = named(ItemEnrichers.EyeOfTheTiger, "Eye of the Tiger (Very Rare)", 224).additionalActivities;
    expect(tiger[1].build.damageParts[0]).toMatchObject({ number: 1, denomination: 6 });
    expect(tiger[1].overrides.data.consumption.scaling.max).toBe("6");
    expect(tiger[2].build.healingPart).toMatchObject({ number: 1, denomination: 6, types: ["temphp"] });
  });

  it("keeps the staff's attack, toggles the featherfrond and gives the shroud's d6 its own roll", () => {
    const staff = named(ItemEnrichers.Suncatcher, "Suncatcher (Rare Staff)", 224, {}, "staff");
    expect(staff.stopDefaultActivity).toBe(false);
    expect(staff.activity.data.damage.parts).toEqual([]);
    expect(named(ItemEnrichers.Suncatcher, "Suncatcher (Rare Wand)", 224).stopDefaultActivity).toBe(true);
    expect(names(staff).slice(0, 2)).toEqual(["Radiant Absorption", "Radiant Deliverance"]);
    expect(staff.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(staff.additionalActivities[1].overrides.addConsumptionScalingMax).toBe("3");
    expect(staff.additionalActivities[0].overrides.data.roll.formula).toMatch(/^max\(1, \d+d8 \+ @attributes\.spell\.mod\)$/);
    const torch = named(ItemEnrichers.SuneaterFeatherfrond, "Suneater Featherfrond", 224);
    expect(torch.type).toBe("enchant");
    expect(torch.effects.map((hint: any) => hint.name)).toEqual(["Suneater Featherfrond: Lit", "Suneater Featherfrond: Lit: Light"]);
    expect(names(named(ItemEnrichers.SunfeatherShroud, "Sunfeather Shroud (Uncommon)", 224))).toEqual(["Sunstep Roll"]);
    expect(names(named(ItemEnrichers.SunfeatherShroud, "Sunfeather Shroud (Very Rare)", 224))).toEqual(["Blinding Flash"]);
    expect(named(ItemEnrichers.SunfeatherShroud, "Sunfeather Shroud (Rare)", 224).activity.data.roll).toBeUndefined();
  });

  it("sustains the mycaxe's spores a turn at a time, on melee hits only", () => {
    const axe = named(ItemEnrichers.PainblinderMycaxe, "Painblinder Mycaxe (Rare Handaxe)", 224, {}, "weapon");
    expect(names(axe)).toEqual(["Painblind Spores", "Inhale Again", "Spores Wear Off"]);
    expect(axe.additionalActivities[1].overrides.noConsumeTargets).toBe(true);
    const spores = effect(axe, "Painblind Spores");
    expect(spores.activitiesMatch).toEqual(["Painblind Spores", "Inhale Again"]);
    expect(spores.options.expiry).toBe("turnStart");
    expect(JSON.parse(spores.changes[0].conditions)).toContainEqual({ k: "roll.attack.type", o: "exact", v: "melee" });
  });

  it("reloads the tommybow as an action only, spends a meal's one use and sockets the magik oil", () => {
    const description = "<p>Reload (3). Reload it using an action.</p>";
    const bow = named(ItemEnrichers.SplintersprayTommybow, "Splinterspray Hand Tommybow (Rare)", 224,
      { description, properties: [{ name: "Reload", notes: "3" }] }, "weapon");
    expect(names(bow)).toEqual(["Reload (Action)", "Splinterspray", "Splinterspray: Second Target"]);
    const meal = named(ItemEnrichers.Rakoyaki, "Rakoyaki (Rare)", 224);
    expect(meal.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(meal.override.uses).toMatchObject({ max: "1", recovery: [] });
    const oil = named(ItemEnrichers.MagikOil, "Magik Oil", 224);
    expect([oil.activity.name, ...names(oil)]).toEqual(["Socket on a Weapon", "Socket on Armor"]);
    expect(oil.effects.map((hint: any) => hint.changes[1])).toMatchObject([
      { key: "system.properties", value: "mgc" },
      { key: "system.properties", value: "stealthDisadvantage", type: "subtract" },
    ]);
    const turret = named(ItemEnrichers.CrawlyAndRollyTurrit, "Rolly Turrit", 224);
    expect(turret.activity.data.range.value).toBe("5");
  });

  it("reaches a bow's long range, lets riders crit and offers both gloomshroom darkvisions", () => {
    const definition = { range: 150, longRange: 600 };
    const sunwing = named(ItemEnrichers.SunwingBow, "Sunwing Longbow (Very Rare)", 224,
      { ...definition, damage: { diceCount: 1, diceValue: 8 }, description: "<p>Solar Beam. DC 15 Dexterity saving throw, taking 3d8 radiant damage.</p>" }, "weapon");
    const daylight = sunwing.additionalActivities.find((activity: any) => activity.init?.name === "Daylight");
    expect(daylight.overrides.data.range).toMatchObject({ value: "600", units: "ft" });
    expect(daylight.overrides.data.activation.condition).toContain("beyond 150 feet");
    expect(sunwing.additionalActivities[0].overrides.data.range.override).toBe(false);
    const fury = named(ItemEnrichers.FelinesFury, "Feline's Fury Heavy Tommybow", 224, definition, "weapon");
    expect(fury.additionalActivities.map((activity: any) => activity.overrides.data.range.value)).toEqual(["600", "600", "600", "600"]);
    const staff = named(ItemEnrichers.Suncatcher, "Suncatcher (Rare Wand)", 224);
    expect(staff.additionalActivities[1].overrides.data.damage.critical.allow).toBe(true);
    const jaw = named(ItemEnrichers.JawBreakers, "Jaw Breakers", 224, {}, "weapon");
    expect(jaw.additionalActivities[0].overrides.data.damage.critical.allow).toBe(true);
    const ring = named(ItemEnrichers.RingOfFungalSymbiosis, "Ring of Fungal Symbiosis (Rare)", 224);
    expect(ring.effects.filter((hint: any) => hint.activityMatch === "Gloomshroom").map((hint: any) => hint.changes[0]))
      .toMatchObject([{ value: "60", type: "upgrade" }, { value: "30", type: "add" }]);
  });

  it("loads the wristbow once, casts the bokken's fly on yourself and fills the unsuffixed melange", () => {
    const wristbow = named(ItemEnrichers.KoboldWristbow, "Kobold Wristbow", 224, {}, "weapon");
    expect(wristbow.activity).toMatchObject({ addItemConsume: true, primaryOnly: true });
    expect(wristbow.override.uses).toMatchObject({ max: "1" });
    expect(wristbow.additionalActivities.map((activity: any) => activity.init?.name ?? activity.overrides.name))
      .toEqual(["Quickshot", "Reload (Action)", "Reload (Bonus Action)"]);
    expect(wristbow.additionalActivities[2].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-@item.uses.spent" });
    expect(wristbow.additionalActivities[2].overrides.data.visibility.requireMagic).toBe(false);
    expect(wristbow.additionalActivities[0].overrides.data.visibility.requireMagic).toBe(true);
    const bokken = named(ItemEnrichers.BonzesBokkenWindRipper, "Bonze's Bokken, Wind Ripper Rapier (Legendary)", 224, {}, "weapon");
    const fly = bokken.additionalActivities.find((activity: any) => activity.init?.name === "Fly");
    expect(fly.overrides.data.range.units).toBe("self");
    expect(fly.overrides.data.target.affects.type).toBe("self");
    const description = "<p>You gain the following benefits:</p><p>Boss Meal. You sense corpses within a radius (varies by rarity) around you.</p>"
      + "<p>Fat (Any). Damage of that type: roll a dice to lower it (varies by rarity).</p>";
    const melange = effect(named(ItemEnrichers.MushroomMelange, "Mushroom Mélange", 224, { description }, "consumable"), "Mushroom Mélange: Meal");
    expect(melange.options.description).toContain("a 60-foot radius");
    expect(melange.options.description).toContain("roll a d4 to lower it.");
    expect(melange.options.description).not.toContain("varies by rarity");
  });

  it("gives each meal its benefits by rarity", () => {
    const meal = (Enricher: TEnricher, name: string, effectName: string) => effect(named(Enricher, name, 224, {}, "consumable"), effectName);
    const rakoyaki = meal(ItemEnrichers.Rakoyaki, "Rakoyaki (Very Rare)", "Rakoyaki: Meal");
    expect(rakoyaki.changes[0]).toMatchObject({ key: "system.abilities.cha.bonuses.check", value: "+3" });
    expect(rakoyaki.ac5eChanges[0].value).toMatch(/^optin; bonus=1d8; oncePerTurn/);
    expect(meal(ItemEnrichers.SkrapyardSosig, "Skrapyard Sosig", "Skrapyard Sosig: Meal").ac5eChanges[0].value).toMatch(/^bonus=1\[lightning\]/);
    expect(meal(ItemEnrichers.TarRasqueMarrowBroth, "Tar-rasque Marrow Broth (Legendary)", "Tar-rasque Marrow Broth: Meal").ac5eChanges[0].value)
      .toMatch(/^optin; bonus=4d4\[necrotic\]/);
  });

});

describe("small partner books item pass, sixth set (2026-12-06)", () => {

  it("gives bane weapons their own damage type and hungry weapons hit dice drains", () => {
    const bane = named(ItemEnrichers.BaneWeapon, "Bane Longsword", 225, { damageType: "Slashing" }, "weapon");
    expect(bane.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 2, denomination: 6, types: ["slashing"] });
    expect(bane.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(named(ItemEnrichers.BaneWeapon, "Bane Weapon", 225).additionalActivities[0].build.damageParts[0].types)
      .toEqual(["bludgeoning", "piercing", "slashing"]);
    const hungry = named(ItemEnrichers.HungryWeapon, "Hungry Greatsword", 225, {}, "weapon");
    expect(names(hungry)).toEqual(["Bond", "Drain Life (Smallest Hit Die)", "Drain Life (Largest Hit Die)", "Drain Life: Heal"]);
    expect(hungry.additionalActivities.slice(1, 3).map((activity: any) => activity.build.consumptionOverride.targets[0]))
      .toMatchObject([{ type: "hitDice", target: "smallest" }, { type: "hitDice", target: "largest" }]);
    expect(hungry.additionalActivities[1].build.damageParts[0].custom.formula).toBe("@consumed.hd + @abilities.con.mod");
  });

  it("negates every resistance and gives each tool its own bonus by rarity", () => {
    const breaker = effect(named(ItemEnrichers.ResistanceBreaker, "Resistance Breaker Longsword", 225, {}, "weapon"), "Resistances Broken");
    expect(breaker.options.expiry).toBe("sourceEnd");
    expect(breaker.changes.map((change: any) => change.value)).toContain("ALL");
    expect(breaker.changes.every((change: any) => change.key === "system.traits.dr.value" && change.type === "subtract")).toBe(true);
    const checks = (rarity: string) => named(ItemEnrichers.ToolsOfTheMaster, `Tools of the Master, Alchemist's Supplies (${rarity})`, 225)
      .effects.filter((hint: any) => hint.name === "Tools of the Master: Tool Checks");
    expect(["Uncommon", "Rare", "Very Rare"].map((rarity) => checks(rarity)[1].changes[0].value)).toEqual(["1", "2", "3"]);
    const [optin, fallback] = checks("Rare");
    expect(optin.ac5eChanges[0].value).toMatch(/^bonus=2; optin; tool\.alchemist; name=Tools of the Master \(Alchemist's Supplies\) \+2;/);
    expect(fallback).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(fallback.changes[0].key).toBe("system.tools.alchemist.roll.bonus");
  });

  it("spends hit dice for the shadow shield and keeps the talons on Strength", () => {
    const sibling = named(ItemEnrichers.ShadowSibling, "Shadow Sibling", 225);
    expect(sibling.additionalActivities.map((activity: any) => activity.build.consumptionOverride.targets[0].target)).toEqual(["smallest", "largest"]);
    expect(sibling.additionalActivities[0].overrides.data.roll.formula).toBe("@consumed.hd");
    const talons = effect(named(ItemEnrichers.CrawlingGauntlet, "Crawling Gauntlet", 225), "Talons");
    expect(talons.changes.find((change: any) => change.key === "system.damage.base.custom.formula").value).toBe("1d6 + @mod");
    expect(talons.changes.find((change: any) => change.key === "activities[attack].attack.ability").value).toBe("str");
  });

  it("replaces DDB's breastplate effect, drops the coat's empty action and the doubled conditions", () => {
    const plate = named(ItemEnrichers.BreastplateOfKamvuulNorek, "Breastplate of Kamvuul Norek", 225);
    expect(plate.clearAutoEffects).toBe(true);
    expect(plate.effects[0].midiChanges.map((change: any) => change.key)).toContain("flags.midi-qol.grants.noCritical.all");
    const coat = (rarity: string) => named(ItemEnrichers.CoatOfManyEyes, `Coat of Many Eyes (${rarity})`, 225);
    expect(coat("Rare").stopDefaultActivity).toBe(true);
    expect(coat("Uncommon").effects.map((hint: any) => hint.name)).not.toContain("Coat of Many Eyes: See Invisibility");
    expect(coat("Rare").effects.map((hint: any) => hint.name)).toContain("Coat of Many Eyes: See Invisibility");
    expect(coat("Rare").override.uses).toMatchObject({ max: "" });
    expect(coat("Very Rare").override).toEqual({});
    const root = named(ItemEnrichers.CoatOfManyEyes, "Coat of Many Eyes", 225, {}, "equipment");
    root.data.system = { armor: { magicalBonus: 1 } };
    root.override.func({ enricher: root });
    expect(root.data.system.armor.magicalBonus).toBeNull();
    expect(named(ItemEnrichers.GrievingTree, "Grieving Tree", 225).clearAutoStatusEffect).toBe(true);
    expect(named(ItemEnrichers.Tongueworm, "Tongueworm", 225).clearAutoStatusEffect).toBe(true);
  });

  it("limits the focus bonus, gates the blade's duty and widens the horn's reach", async () => {
    const tools = named(ItemEnrichers.ToolsOfTheMaster, "Tools of the Master, Alchemist's Supplies (Rare)", 225);
    expect(tools.clearAutoEffects).toBe(true);
    const focus = tools.effects.filter((hint: any) => hint.name === "Tools of the Master: Spell Focus");
    expect(focus[0].ac5eChanges[0].value).toMatch(/^bonus=2; optin; isSpell;/);
    expect(focus[1]).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(focus[1].changes.map((change: any) => change.key)).toEqual(["system.rolls.attack.msak.bonus", "system.rolls.attack.rsak.bonus"]);
    const blade = named(ItemEnrichers.ShaaratdoovolTheBladeOfTruth, "Shaarat'doovol, the Blade of Truth", 225, {}, "weapon");
    blade.data.system = { activities: {} };
    blade.data.effects = [{ name: "Shaarat'doovol, the Blade of Truth", transfer: true, disabled: false }];
    await blade.cleanup();
    expect(blade.data.effects[0]).toMatchObject({ name: "Unyielding Duty", disabled: true });
    const horn = named(ItemEnrichers.GhaalduurTheMightyDirge, "Ghaal'duur, the Mighty Dirge", 225);
    expect(horn.activity.data.target.affects).toMatchObject({ type: "ally", count: "" });
    expect(horn.additionalActivities[0].build.saveOverride.dc).toEqual({ calculation: "cha", formula: "" });
  });

  it("aims the weapon riders at the creature hit and lets any rescuer free a prisoner", async () => {
    expect(named(ItemEnrichers.BaneWeapon, "Bane Longsword", 225, { damageType: "Slashing" }, "weapon").additionalActivities[0].build.rangeOverride.units).toBe("spec");
    expect(named(ItemEnrichers.HungryWeapon, "Hungry Longsword", 225, {}, "weapon").additionalActivities[1].build.rangeOverride.units).toBe("spec");
    const tree = named(ItemEnrichers.GrievingTree, "Grieving Tree", 225).additionalActivities;
    const free = tree.find((activity: any) => activity.init?.name === "Free a Prisoner");
    const wounds = tree.find((activity: any) => activity.init?.name === "Freeing Wounds");
    expect([free.overrides.data.visibility.requireMagic, wounds.overrides.data.visibility.requireMagic]).toEqual([false, false]);
    expect(free.build.targetOverride.affects.special).toMatch(/^The rescuer/);
    const helm = named(ItemEnrichers.HelmOfTheSentinel, "Helm of the Sentinel", 225).additionalActivities[0];
    expect([helm.init.name, helm.build.spellOverride.spellbook]).toEqual(["Counterspell Ward: Trigger", false]);
    const helmItem = named(ItemEnrichers.HelmOfTheSentinel, "Helm of the Sentinel", 225);
    helmItem.data.system = { activities: { trigger: { type: "cast", name: "Counterspell Ward: Trigger", spell: {} } } };
    await helmItem.cleanup();
    expect(helmItem.data.system.activities.trigger.spell.ability).toBe("wis");
    const force = named(ItemEnrichers.ForceStaff, "Force Staff", 225, {}, "weapon").activity;
    expect(force.data.range).toMatchObject({ value: "2400", units: "ft" });
    expect(force.activationCondition).toContain("Normal range 600 feet, long range 2,400 feet");
    const cauldron = named(ItemEnrichers.GhallandaCauldron, "Ghallanda Cauldron", 225).effects;
    expect(cauldron.map((hint: any) => [Boolean(hint.ac5eOnly), Boolean(hint.ac5eNever), hint.options.durationSeconds]))
      .toEqual([[true, false, null], [false, true, null]]);
    expect(named(ItemEnrichers.ForceStaff, "Force Staff", 225, {}, "weapon").activity.data.target.affects.type).toBe("creatureOrObject");
    const messenger = named(ItemEnrichers.FinalMessenger, "Final Messenger", 225);
    expect([messenger.activity.name, ...names(messenger)]).toEqual(["Release", "Integrate", "Review Data"]);
    expect(messenger.activity.activationType).toBe("bonus");
  });

  it("gives Exploring Eberron's siege staff root a release in place of the strike", () => {
    const root = named(ItemEnrichers.SiegeStaff, "Siege Staff", 225, {}, "weapon");
    expect(root.type).toBe("utility");
    expect(root.activity.name).toBe("Release");
    expect(root.additionalActivities).toEqual([]);
    const other = named(ItemEnrichers.SiegeStaff, "Siege Staff", 1, {}, "weapon");
    expect(other.type).toBeNull();
    expect(other.additionalActivities.length).toBeGreaterThan(0);
  });

});

describe("small partner books item pass, seventh set (2026-12-06)", () => {

  it("reads razortooth bleed levels and attack bonus from the rarity, the root as uncommon", () => {
    const sword = (name: string) => named(ItemEnrichers.RazortoothWeapon, name, 230, {}, "weapon");
    expect(["Uncommon", "Rare", "Very Rare", "Legendary"].map((rarity) => sword(`Razortooth Rapier (${rarity})`).levels)).toEqual([1, 2, 3, 4]);
    expect(sword("Razortooth Rapier (Uncommon)").activity.data).toBeUndefined();
    expect(sword("Razortooth Rapier (Legendary)").activity.data.attack.bonus).toBe("3");
    expect(named(ItemEnrichers.RazortoothWeapon, "Razortooth Sword", 230).levels).toBe(1);
    const legendary = sword("Razortooth Greatsword (Legendary)");
    expect(names(legendary)).toEqual(["Bleed", "Bleed Damage", "Treat Bleeding"]);
    const bleed = effect(legendary, "Bleed Effect: 4 Levels");
    expect(bleed.midiChanges[0].value).toContain("damageRoll=4 * @stackCount,damageType=slashing");
    expect(bleed.daeStackable).toBe("count");
    expect(legendary.additionalActivities[1].overrides.data.consumption.scaling).toEqual({ allowed: true, max: "30" });
  });

  it("gives each survey tool its own check, and each plant record its own benefit", () => {
    const check = (name: string) => named(ItemEnrichers.DinosaurSurveyTool, name, 230).activity;
    expect(check("Excavator's Tools")).toBeTruthy();
    const khitania = (part: string) => effect(named(ItemEnrichers.KhitaniaColumnispicata, `Khitania columnispicata ${part}`, 230), `Hyper-thermo-genetic: Cold ${part === "Seed" ? "Immunity" : "Resistance"}`);
    expect(khitania("Paste").changes[0].key).toBe("system.traits.dr.value");
    expect(khitania("Seed").changes[0].key).toBe("system.traits.di.value");
    expect(khitania("Seed").options.durationSeconds).toBe(60);
    const marsilea = (name: string) => named(ItemEnrichers.MarsileaSpPotion, name, 230);
    expect(marsilea("Marsilea sp. Potion").type).toBe("utility");
    expect(marsilea("Marsilea sp. Potion (Incorrectly Harvested)").type).toBe("damage");
    expect(marsilea("Marsilea sp. Potion (Incorrectly Harvested)").activity.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 4, types: ["psychic"] });
    const kriss = effect(named(ItemEnrichers.KrissOfHateg, "Kriss of Haţeg", 230, {}, "weapon"), "Shrunk by the Kriss");
    expect(kriss.changes.map((change: any) => change.key)).toEqual(["system.traits.size", ...["mwak", "rwak", "msak", "rsak"].map((type) => `system.rolls.damage.${type}.bonus`)]);
    expect(kriss.changes[0]).toMatchObject({ type: "subtract", value: "1" });
  });

  it("adds the staffs' bonus to spells and keeps DDB's own effects", () => {
    const staff = named(ItemEnrichers.StaffOfUnsparedExpense, "Staff of Unspared Expense", 230, {}, "weapon");
    expect(staff.clearAutoEffects).toBe(false);
    expect(effect(staff, "Staff of Unspared Expense: Spellcasting Bonus").changes.map((change: any) => [change.key, change.value]))
      .toEqual([["system.rolls.attack.msak.bonus", "+3"], ["system.rolls.attack.rsak.bonus", "+3"], ["system.bonuses.spell.dc", "+3"]]);
    const kharash = named(ItemEnrichers.KharashsPromise, "Kharash's Promise", 300);
    expect(kharash.clearAutoEffects).toBe(true);
    const attack = effect(kharash, "Kharash's Promise").changes.find((change: any) => change.key === "attack");
    expect(attack).toMatchObject({ type: "dnd5e.bonus", value: "3" });
    expect(attack.conditions).toContain("bard");
    expect(effect(kharash, "Kharash's Promise").changes.map((change: any) => change.key)).not.toContain("system.bonuses.spell.dc");
    const [modifyDC, globalDC] = kharash.effects.filter((hint: any) => hint.name === "Kharash's Promise: Bard Spell DCs");
    expect(modifyDC.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.modifyDC", value: "bonus=3; isSpell && item.classIdentifier === 'bard'" });
    expect(globalDC).toMatchObject({ ac5eNever: true, changes: [{ key: "system.bonuses.spell.dc", value: "+3" }] });
    const beggar = named(ItemEnrichers.BeggarsWisdom, "Beggar's Wisdom", 300).effects;
    expect(beggar[0].ac5eChanges[0].value).toMatch(/^bonus=1d4; once;/);
    expect(beggar[1].daeSpecialDurations).toEqual(["isCheck", "isSkill"]);
    expect(names(kharash)).toEqual(["Surety of Dominance"]);
  });

  it("gives Quickstone's weapon families their critical, aberration and stone riders", () => {
    const demonglass = named(ItemEnrichers.DemonglassWeapon, "Demonglass Longsword", 300, {}, "weapon");
    expect(names(demonglass)).toEqual(["Terrify", "Fiendish Vigour"]);
    expect(effect(demonglass, "Demonglass: Frightened").statuses).toEqual(["Frightened"]);
    expect(effect(demonglass, "Fiendish Vigour").changes).toHaveLength(6);
    const stonebane = named(ItemEnrichers.StonebaneWeapon, "Stonebane Longsword", 300, {}, "weapon");
    stonebane.data.system = { damage: { base: { types: ["slashing"] } } };
    expect(stonebane.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 6, types: ["slashing"] });
    expect(named(ItemEnrichers.StonebaneWeapon, "Stonebane Weapon", 300).additionalActivities[0].build.damageParts[0].types)
      .toEqual(["bludgeoning", "piercing", "slashing"]);
    expect(effect(stonebane, "Stonebane: Against Stone")).toBeUndefined();
    setDnd5e61Features(true);
    try {
      const stone = effect(stonebane, "Stonebane: Against Stone");
      expect(stone.options).toMatchObject({ transfer: true, disabled: true });
      expect(stone.changes.every((change: any) => JSON.stringify(change.conditions).includes("item.identifier"))).toBe(true);
    } finally {
      setDnd5e61Features(false);
    }
    stonebane.data.system = { properties: ["vst", "mgc"] };
    expect(stonebane.override.data.system.properties).toEqual(["vst"]);
    expect(effect(demonglass, "Demonglass: Frightened").options.expiry).toBe("targetEnd");
    expect(effect(demonglass, "Fiendish Vigour").options.expiry).toBe("sourceEnd");
    const picks = named(ItemEnrichers.ShockAndOre, "Shock and Ore", 300, {}, "weapon");
    picks.data.system = { properties: ["ver", "mgc"] };
    expect(picks.override.data.system.properties).toEqual(["ver", "mgc", "lgt"]);
  });

  it("sets the Quickstone casts' DCs, uses and activations", async () => {
    const cast = (name: string, extra: Record<string, any> = {}) => ({ type: "cast", name, spell: { properties: ["vocal", "somatic", "material"] }, ...extra });
    const scroll = named(ItemEnrichers.DrySpell, "Dry Spell", 300);
    scroll.data.system = { activities: { a: cast("Control Water (Dry Spell)") } };
    await scroll.cleanup();
    expect(scroll.data.system.activities.a.spell.challenge).toMatchObject({ save: "15", override: true });
    const torc = named(ItemEnrichers.QuickstoneWhisperer, "Quickstone Whisperer", 300);
    torc.data.system = { activities: { a: cast("Mold Earth (Quickstone Whisperer)"), b: cast("Meld into Stone (Quickstone Whisperer)") } };
    await torc.cleanup();
    expect(torc.data.system.activities.a.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(torc.data.system.activities.b.uses.recovery).toEqual([{ period: "dusk", type: "recoverAll" }]);
    const picks = named(ItemEnrichers.ShockAndOre, "Shock and Ore", 300, {}, "weapon");
    picks.data.system = { activities: { a: cast("Earth Tremor (Shock and Ore)") } };
    await picks.cleanup();
    expect(picks.data.system.activities.a.activation).toMatchObject({ type: "reaction", override: true });
    expect(picks.data.system.activities.a.range).toMatchObject({ units: "spec", override: true });
    expect(picks.data.system.activities.a.target.template).toMatchObject({ type: "radius", size: "10" });
    const draught = named(ItemEnrichers.DaffsWonderfulDraught, "Daff's Wonderful Draught", 300);
    expect(draught.override).toBeNull();
    expect(draught.activity.noConsumeTargets).toBe(true);
    expect(names(draught)).toEqual(["1-3: Regain Hit Points", "Detect Thoughts", "Haste", "Tasha's Hideous Laughter"]);
    expect(draught.additionalActivities.map((activity: any) => activity.overrides.addItemConsume)).toEqual([true, true, true, true]);
    draught.data.system = { activities: { a: { type: "cast", name: "Haste", spell: {} }, b: { type: "cast", name: "Tasha's Hideous Laughter", spell: {} } } };
    await draught.cleanup();
    expect(draught.data.system.activities.a.spell.spellbook).toBe(false);
    expect(draught.data.system.activities.b.duration).toMatchObject({ value: "1", units: "minute", concentration: false, override: true });
  });

  it("composes the blunderbuss rifles with their magazine and spends a shot on scrap", () => {
    const definition = { description: "Reload", properties: [{ name: "Reload", notes: "5" }] };
    const Composed = ItemEnrichers.BarronsBlunderbuss.withFirearm(ItemEnrichers.HuntingRifle as any);
    const rifle: any = named(Composed as any, "Barron's Blunderbuss (Rare Hunting Rifle)", 230, definition, "weapon");
    rifle.ddbEnricher.firearmFallback = true;
    expect(rifle).toBeInstanceOf(ItemEnrichers.HuntingRifle);
    expect(names(rifle)).toEqual(["Reload (Action)", "Reload (Bonus Action)", undefined]);
    expect(rifle.additionalActivities[2].overrides).toMatchObject({ name: "Scrap Shot", addItemConsume: true });
    const musket = named(ItemEnrichers.BarronsBlunderbuss, "Barron's Blunderbuss (Rare Musket)", 230, {}, "weapon");
    expect(musket.additionalActivities[0].overrides).toMatchObject({ name: "Scrap Shot", addItemConsume: false });
    expect(named(ItemEnrichers.BarronsBlunderbuss, "Barron's Blunderbuss", 230, {}, "ammunition").additionalActivities).toEqual([]);
  });

  it("summons SRD worgs per figurine thrown and the dice's dinosaur after a free roll", () => {
    const worgs = named(ItemEnrichers.FigurineOfWondrousPowerByeshkWorgPack, "Figurine of Wondrous Power, Byeshk Worg Pack", 300);
    expect(worgs).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(worgs.activity).toMatchObject({ name: "Throw Figurines", addScalingMode: "amount", addConsumptionScalingMax: "4" });
    expect(worgs.activity.profileKeys).toEqual([{ count: "@scaling", name: expect.stringContaining("Worg") }]);
    expect(effect(worgs, "Byeshk Worg").changes.map((change: any) => [change.key, change.value]))
      .toEqual([["system.traits.di.value", "psychic"], ["system.traits.ci.value", "charmed"], ["system.traits.ci.value", "frightened"]]);
    expect(effect(worgs, "Byeshk Worg").ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.damage.bonus",
      value: expect.stringMatching(/^bonus=2d6\[piercing\]; item\.name === 'Bite' && opponentActor\.creatureType\.includes\('aberration'\)$/),
    });
    const dice = named(ItemEnrichers.DiceOfTheDinosaur, "Dice of the Dinosaur", 230);
    expect(dice.type).toBe("utility");
    expect(dice.activity).toMatchObject({ name: "Roll the Dice", noConsumeTargets: true });
    const summon = dice.additionalActivities[0];
    expect([summon.init.type, summon.overrides.addItemConsume, summon.overrides.data.profiles.length]).toEqual(["summon", true, 6]);
    expect(summon.overrides.data.roll).toBeUndefined();
    const staff = named(ItemEnrichers.StaffOfUnsparedExpense, "Staff of Unspared Expense", 230, {}, "weapon");
    expect(staff.additionalActivities[1].overrides.data.match.disposition).toBe(false);
  });

  it("reads the ceratopsian plate root as rare plate and halves the femur's weight", () => {
    const root = named(ItemEnrichers.CeratopsianArmor, "Ceratopsian Plate", 230, {}, "equipment");
    expect(root.override.data.system).toMatchObject({ type: { value: "heavy", baseItem: "plate" }, armor: { value: 18, magicalBonus: 1, dex: 0 } });
    expect(named(ItemEnrichers.CeratopsianArmor, "Ceratopsian Plate (Rare)", 230, {}, "equipment").override).toBeNull();
    expect(effect(root, "Knocked Prone").activityMatch).toBe("Contested Strength");
    const femur = named(ItemEnrichers.SauropodFemur, "Sauropod Femur (Maul)", 230, {}, "weapon");
    femur.data.system = { weight: { value: 10, units: "lb" } };
    expect(femur.override.data.system.weight).toEqual({ value: 5, units: "lb" });
    const shard = named(ItemEnrichers.EvoluniteShard, "Evolunite Shard", 230);
    expect(shard.additionalActivities[0].overrides.data.profiles).toEqual([{ name: "Crab#16833" }]);
    expect(shard.additionalActivities[0].overrides.data.transform).toMatchObject({ customize: true, preset: "" });
  });

});

describe("small partner books item pass, eighth set (2026-12-06)", () => {

  const relic = (Enricher: TEnricher, name: string, parsingType = "wondrous") => named(Enricher, name, 193, {}, parsingType);

  it("reads each relic's tier and save DC from its record name, the root as Rare with a note", () => {
    const hide = (suffix: string) => relic(ItemEnrichers.HideOfTheBrimstoneBehemoth, `Hide of the Brimstone Behemoth${suffix}`);
    expect(["", ", +1", ", +2", ", +3"].map((suffix) => [hide(suffix).bonus, hide(suffix).dc])).toEqual([[1, 17], [1, 17], [2, 18], [3, 19]]);
    expect(hide("").isRoot).toBe(true);
    expect(hide("").override.descriptionSuffix).toContain("Rare tier");
    expect(hide(", +1").override.descriptionSuffix).toBeUndefined();
    expect(names(hide(", +1"))).toEqual(["Deep-Dweller"]);
    expect(names(hide(", +2"))).toEqual(["Deep-Dweller", "Hellfire Maw"]);
    const maw = hide(", +3").additionalActivities[1];
    expect(maw.build.saveOverride.dc.formula).toBe("19");
    expect(maw.build.damageParts.map((part: any) => part.types[0])).toEqual(["fire", "necrotic"]);
  });

  it("routes the Legendary cane's and the Very Rare+ lanterns' summons to the SRD table", () => {
    const cane = findSRDItemSummon("Cane of Phillip Druskenvald, +3");
    expect(cane?.activityName).toBe("Sin-Binder's Call");
    expect(cane?.profiles.map((profile) => profile.creature)).toEqual(["Hell Hound", "Incubus", "Succubus"]);
    expect(findSRDItemSummon("Cane of Phillip Druskenvald, +2")).toBeNull();
    expect(findSRDItemSummon("Lantern of the Chained Reaper, +2")?.profiles).toEqual([{ creature: "Ghost" }]);
    expect(findSRDItemSummon("Lantern of the Chained Reaper, +1")).toBeNull();
  });

  it("raises the curses' save DCs from their own uses", () => {
    const witchlight = named(ItemEnrichers.BlackCandle, "Black Candle", 193).additionalActivities[1];
    expect(witchlight.build.saveOverride.dc.formula).toBe("0 + @activity.uses.spent * 2");
    expect(witchlight.overrides.data.uses).toEqual({ spent: 0, max: "15", recovery: [] });
    expect(witchlight.overrides).toMatchObject({ addActivityConsume: true, noConsumeTargets: false });
    expect(witchlight.overrides.data.consumption.scaling).toEqual({ allowed: true, max: "2" });
    expect(witchlight.build.damageParts[0].custom).toEqual({ enabled: true, formula: "(2d6) * @scaling" });
    const coin = named(ItemEnrichers.JinxedPokerChip, "Jinxed Poker Chip", 193).additionalActivities[1];
    expect(coin.build.saveOverride.dc.formula).toBe("0 + @activity.uses.spent * 1");
    expect(coin.overrides).toMatchObject({ addActivityConsume: false, noConsumeTargets: true });
    expect(coin.overrides.data.uses.max).toBe("30");
    const dance = named(ItemEnrichers.RevelrySuit, "Revelry Suit", 193);
    expect(effect(dance, "Dancing Curse: Folk Dance").options.expiry).toBe("sourceStart");
    expect(dance.override.data.system.armor.magicalBonus).toBe(2);
  });

  it("spends the potions' quantity on drinking and leaves their follow-ups free", () => {
    for (const Enricher of [ItemEnrichers.DraughtOfTheRedHunger, ItemEnrichers.SightOfSin, ItemEnrichers.WytchwoodSap]) {
      expect(named(Enricher, "Potion", 193).override.spendOwnQuantity).toBe(true);
    }
    const reaper = named(ItemEnrichers.ReapersRevenge, "Reaper's Revenge", 193);
    expect(reaper.type).toBe("heal");
    expect(reaper.activity.data.healing).toMatchObject({ number: 3, denomination: 8, types: ["temphp"] });
    expect(reaper.activity.addItemConsume).toBe(true);
    const nectar = named(ItemEnrichers.NectarOfTheGreenMan, "Nectar of the Green Man", 193);
    expect(nectar.activity.data.save.dc.formula).toBe("15");
    const night = named(ItemEnrichers.NightwatcherPotion, "Nightwatcher Potion", 193).effects;
    expect(night.map((hint: any) => hint.options.durationSeconds)).toEqual([86400, 259200]);
  });

  it("transforms the tonic's drinker into the Frog by its DDB id", () => {
    const drink = named(ItemEnrichers.LilypadTonic, "Lilypad Tonic", 193).activity;
    expect(drink.data.profiles[0].name).toBe("Frog#4775816");
    expect(drink.data.settings.keep).toEqual(["hp", "type"]);
  });

  it("fixes the gaps in DDB's records: the staff's ward, the tooth's critical range and the worn items' bonuses", () => {
    const staff = (suffix: string) => relic(ItemEnrichers.StaffOfFarrynOfTheGreenwood, `Staff of Farryn of the Greenwood${suffix}`, "weapon");
    expect(["", ", +1", ", +2", ", +3"].map((suffix) => Boolean(effect(staff(suffix), "Living Ward")))).toEqual([true, false, true, true]);
    const tooth = (suffix: string) => relic(ItemEnrichers.ToothOfTheJinxedLeviathan, `Tooth of the Jinxed Leviathan${suffix}`, "weapon").activity;
    expect(tooth(", +1").data).toBeUndefined();
    expect(tooth(", +2").data.attack.critical.threshold).toBe(19);
    expect(effect(named(ItemEnrichers.GreenRibbon, "Green Ribbon", 193), "Green Ribbon").changes[0])
      .toMatchObject({ key: "system.attributes.death.roll.bonus", value: "+5" });
    expect(effect(named(ItemEnrichers.DevilboneButton, "Devilbone Button", 193), "Protective Bone").changes[0].value).toBe("5 + @abilities.con.mod");
    const grasp = effect(named(ItemEnrichers.WitheredHand, "Withered Hand", 193), "Withering Grasp");
    expect(grasp.changes.map((change: any) => [change.key, change.value])).toEqual([
      ["name", "{} (Withering Grasp)"], ["system.range.reach", "30"], ["system.damage.base.types", "necrotic"],
    ]);
  });

  it("gives the relic roots the Rare properties DDB leaves off them, and nothing above Rare", () => {
    const hide = relic(ItemEnrichers.HideOfTheBrimstoneBehemoth, "Hide of the Brimstone Behemoth");
    expect(effect(hide, "Deep-Dweller: Fire Resistance and Burrow").changes.map((change: any) => change.key))
      .toEqual(["system.traits.dr.value", "system.attributes.movement.speeds.burrow"]);
    expect(effect(relic(ItemEnrichers.HideOfTheBrimstoneBehemoth, "Hide of the Brimstone Behemoth, +1"), "Deep-Dweller: Fire Resistance and Burrow")).toBeUndefined();
    expect(effect(relic(ItemEnrichers.PlanchetteOfAdelaDruskenvald, "Planchette of Adela Druskenvald"), "Starlight Ward: Radiant Resistance")).toBeDefined();
    expect(relic(ItemEnrichers.WhistleOfTheVagrant, "Whistle of the Vagrant").clearAutoEffects).toBe(true);
    expect(relic(ItemEnrichers.WhistleOfTheVagrant, "Whistle of the Vagrant, +2").clearAutoEffects).toBe(false);
  });

  it("keeps the curse counters apart from the saves they set", () => {
    const boat = named(ItemEnrichers.ToyRiverboat, "Toy Riverboat", 193);
    const [, curse, raise] = boat.additionalActivities;
    expect(curse.build.saveOverride.dc.formula).toBe("0 + @item.uses.spent * 2");
    expect(curse.overrides).toMatchObject({ noConsumeTargets: true, addActivityConsume: false });
    expect(curse.overrides.data.uses).toBeUndefined();
    expect(raise.init.name).toBe("Haunting Curse: Raise the DC");
    expect(raise.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(boat.override.uses).toMatchObject({ max: "15", recovery: [] });
    const hand = named(ItemEnrichers.WitheredHand, "Withered Hand", 193);
    expect(hand.override.uses).toMatchObject({ max: "99", recovery: [] });
    const [, loss, afterRest] = hand.additionalActivities;
    expect(loss.overrides).toMatchObject({ addItemConsume: true, addActivityConsume: true });
    expect(afterRest.build.activationOverride.type).toBe("longRest");
    expect(afterRest.build.damageParts[0]).toMatchObject({ custom: { enabled: true, formula: "@item.uses.spent" }, types: ["maximum"] });
  });

  it("offers Rotting Touch with Strength, Dexterity or Wisdom, and lights the lantern's skill bonus", () => {
    const idol = relic(ItemEnrichers.IdolOfTheBeastOfBlight, "Idol of the Beast of Blight, +2");
    expect(effect(idol, "Rotting Touch").changes.map((change: any) => change.key)).toEqual(["name", "activities[attack].damage.parts"]);
    expect(effect(idol, "Rotting Touch (Wisdom)").changes[1]).toMatchObject({ key: "activities[attack].attack.ability", value: "wis" });
    expect(effect(idol, "Rotting Touch (Dexterity)").changes[1]).toMatchObject({ key: "activities[attack].attack.ability", value: "dex" });
    expect(named(ItemEnrichers.JinxedPokerChip, "Jinxed Poker Chip", 193).override.uses)
      .toMatchObject({ max: "1", recovery: [{ period: "dusk", type: "recoverAll" }] });
    const lantern = relic(ItemEnrichers.LanternOfTheChainedReaper, "Lantern of the Chained Reaper, +3");
    expect(lantern.clearAutoEffects).toBe(true);
    expect(effect(lantern, "Ghostly Flame").changes.slice(0, 2).map((change: any) => [change.key, change.value]))
      .toEqual([["system.skills.inv.roll.bonus", "3"], ["system.skills.prc.roll.bonus", "3"]]);
  });

  it("keeps the alternative and conditional effects off midi-qol's apply-all path", () => {
    expect(named(ItemEnrichers.NightwatcherPotion, "Nightwatcher Potion", 193).activity.data.midiProperties).toEqual({ chooseEffects: true });
    expect(named(ItemEnrichers.SightOfSin, "Sight of Sin", 193).activity.data.midiProperties).toBeUndefined();
    const cauldron = relic(ItemEnrichers.CauldronOfTheVermintollCoven, "Cauldron of the Vermintoll Coven, +3");
    const abomination = cauldron.additionalActivities.find((activity: any) => activity.init?.name === "Coven Abomination");
    expect(abomination.overrides.data.midiProperties).toEqual({ chooseEffects: true });
    expect(effect(cauldron, "Coven Abomination: Agony").activityMatch).toBe("Coven Abomination: Agony");
    const fungus = named(ItemEnrichers.ChunkOfOozingFungus, "Chunk of Oozing Fungus", 193);
    expect(effect(fungus, "Spore Cloud: Incapacitated").activityMatch).toBe("Spore Cloud: Failed by 5 or More");
  });

  it("gives The Bag a Bag of Holding's capacity", async () => {
    const bag = named(ItemEnrichers.TheBag, "The Bag", 193);
    bag.data.system.uses = { max: "3" };
    await bag.cleanup();
    expect(bag.data.system.capacity.weight).toEqual({ value: 500, units: "lb" });
    expect(bag.data.system.properties).toContain("weightlessContents");
    expect(bag.data.system.uses).toBeUndefined();
  });

});

describe("small partner books item pass, ninth set (2026-12-06)", () => {

  const gh = (Enricher: TEnricher, name: string, parsingType = "wondrous") => named(Enricher, name, 207, {}, parsingType);
  const mod = (Enricher: TEnricher, name: string, parsingType = "wondrous") => named(Enricher, name, 196, {}, parsingType);
  const attackData = (...activities: any[]) => ({
    type: "weapon",
    system: { activities: Object.fromEntries(activities.map((activity, index) => [`act${index}`, activity])) },
  });

  it("gives typed Grim Hollow ammunition the weapon's dice in its own type, and incendiary an extra 1d4 fire", () => {
    const damage = (name: string) => gh(ItemEnrichers.GrimHollowAdvancedAmmunition, name).override.data?.system.damage;
    expect(damage("Arrow, Slashing")).toMatchObject({
      replace: true,
      base: { types: ["slashing"], custom: { enabled: true, formula: "(@item.damage.base.number)d(@item.damage.base.denomination)" } },
    });
    expect(damage("Sling Bullet, Whistling").base.types).toEqual(["bludgeoning"]);
    expect(damage("Bolt, Desecrated (5)").base.types).toEqual(["necrotic"]);
    expect(damage("Arrow, Incendiary (5)")).toMatchObject({ replace: false, base: { number: 1, denomination: 4, types: ["fire"] } });
    expect(damage("Arrow, Ranging")).toBeUndefined();
    const blessed = gh(ItemEnrichers.GrimHollowAdvancedAmmunition, "Arrow, Blessed");
    expect(blessed.activity.name).toBe("Blessed Ammunition: Hit");
    expect(blessed.activity.data.midiProperties).toEqual({ otherActivityCompatible: false });
    expect(blessed.effects.map((hint: any) => [hint.name, hint.options.expiry])).toEqual([
      ["Blessed Ammunition: Slowed", "targetEnd"], ["Blessed Ammunition: No Reactions", "targetStart"],
    ]);
  });

  it("gives Champion's weapons a 19 critical range on every attack", () => {
    const data = attackData({ type: "attack", attack: {} }, { type: "utility" });
    mod(ItemEnrichers.DrakkenheimChampionsWeapon, "Champion's Longbow", "weapon").override.func({ enricher: { data } });
    expect(data.system.activities.act0.attack).toEqual({ critical: { threshold: 19 } });
    expect((data.system.activities.act1 as any).attack).toBeUndefined();
  });

  it("applies the Drakkenheim conditions as named, applied effects keyed by item family", () => {
    const item = (name: string, parsingType = "wondrous") => mod(ItemEnrichers.DrakkenheimConditionItem, name, parsingType);
    const ring = item("Electric Charge Ring");
    expect(ring.type).toBe("utility");
    expect(ring.activity).toMatchObject({ name: "Shock", activationType: "special", noeffect: false });
    expect(ring.effects[0]).toMatchObject({ name: "Shocked", activityMatch: "Shock", options: { transfer: false, expiry: "sourceStart" } });
    expect(item("Circlet of Valor").effects[0].options.expiry).toBe("targetEnd");
    const armor = item("Frozen Studded Leather Armor");
    expect([armor.type, armor.activity.name, armor.effects[0].name]).toEqual(["save", "Freeze the Attacker", "Frozen (DC 15)"]);
    const maul = item("Dazing Maul", "weapon");
    expect(maul.additionalActivities[0].overrides.data.midiProperties).toEqual({ otherActivityCompatible: false });
    expect([maul.type, maul.activity, names(maul)]).toEqual([null, null, ["Daze"]]);
    const charm = item("Charm of Swarms");
    // the 5 feet limits who can be set burning, not the later damage
    expect(charm.activity.data.range).toMatchObject({ value: null, units: "spec", special: "The burning creature" });
    expect(charm.additionalActivities[0].overrides.data.range).toMatchObject({ value: "5", units: "ft" });
    const swarm = effect(charm, "Burning (2d6 Necrotic)");
    expect(swarm.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.attack.advantage");
    const helm = item("Helm of Burning Rage");
    expect(effect(helm, "Helm of Burning Rage: Raging").options).toMatchObject({ transfer: true, disabled: true });
    // the condition goes on a utility so midi does not apply it with a later damage roll
    expect([helm.type, helm.activity.name, helm.activity.noeffect, names(helm)])
      .toEqual(["damage", "Burning Damage (2d4 Fire)", true, ["Burning (2d4 Fire)"]]);
    expect(helm.additionalActivities[0].init.type).toBe("utility");
    expect(effect(helm, "Burning (2d4 Fire)").activityMatch).toBe("Burning (2d4 Fire)");
    const bracers = item("Bracers of Arc Lightning");
    expect([bracers.activity.name, bracers.activity.noeffect, names(bracers)]).toEqual(["Arc Lightning", true, ["Shocked"]]);
    expect(effect(bracers, "Shocked").activityMatch).toBe("Shocked");
    const wand = item("Wand of the Precocious Apprentice");
    expect([wand.activity.noeffect, wand.activity.removeDamageParts, wand.effects]).toEqual([true, true, []]);
    expect(wand.activity.damageParts[0].types).toContain("psychic");
    expect(item("Gloves of Ratling Agility").activity).toBeNull();
  });

  it("starts the charged gauntlets empty, gains charges by negative spend and enchants the unarmed strike", async () => {
    const gauntlets = mod(ItemEnrichers.ChargedGauntlets, "Charged Gauntlets");
    expect(gauntlets.override.uses).toEqual({ max: "10", spent: 10, recovery: [{ period: "lr", type: "loseAll", formula: undefined }] });
    expect(gauntlets.activity.itemConsumeValue).toBe("-min(1, @item.uses.spent)");
    expect(gauntlets.effects.map((hint: any) => hint.name)).toEqual(["Charged", "Overcharged"]);
    expect(effect(gauntlets, "Overcharged").changes[2].key).toBe("activities[attack].damage.parts");
    gauntlets.data.system.activities = {
      wave: { type: "cast", name: "Destructive Wave (Charged Gauntlets)", spell: {} },
      wall: { type: "cast", name: "Wall of Force (Charged Gauntlets)", spell: {} },
    };
    await gauntlets.cleanup();
    expect(gauntlets.data.system.activities.wave.spell.challenge.save).toBe("8 + @prof + @abilities.wis.mod");
    expect(gauntlets.data.system.activities.wall.spell.challenge).toBeUndefined();
  });

  it("merges the hammer of chaos's typed attacks into one damage activity and sets its thrown range", () => {
    const data = attackData(
      { type: "attack", name: "", damage: { parts: [] } },
      { type: "attack", name: "Restriction: See description", damage: { parts: [{ types: ["acid"] }] } },
    );
    const hammer = mod(ItemEnrichers.HammerOfChaos, "Maul of Chaos", "weapon");
    hammer.override.func({ enricher: { data } });
    expect(Object.keys(data.system.activities)).toEqual(["act0"]);
    expect((data.system.activities.act0 as any).damage.parts).toEqual([]);
    expect((data.system as any).range).toEqual({ value: 30, long: 90 });
    expect(names(hammer)).toEqual(["Chaos Damage"]);
    const chaos = hammer.additionalActivities[0].build.damageParts[0];
    expect([chaos.number, chaos.denomination, chaos.types.length]).toEqual([2, 8, 6]);
    expect(mod(ItemEnrichers.HammerOfChaos, "Hammer of Chaos").override).toBeNull();
  });

  it("keeps the injector's parsed poison saves, gives them the once-per-turn trigger and drops Loading", async () => {
    const crossbow = mod(ItemEnrichers.InjectorsCrossbow, "Injector's Hand Crossbow", "weapon");
    expect(crossbow.keepParsedActivities).toBe(true);
    const data = { type: "weapon", system: { properties: ["amm", "lgt", "lod", "mgc"], activities: { act0: { type: "attack", activation: { type: "action", value: 1 } } } } };
    crossbow.override.func({ enricher: { data } });
    expect(data.system.properties).toEqual(["amm", "lgt", "mgc"]);
    expect((data.system.activities.act0.activation as any).condition).toContain("free hand");
    expect(names(crossbow)).toEqual(["Virulent"]);
    expect(crossbow.effects.map((hint: any) => [hint.name, hint.activityMatch, hint.options.transfer])).toEqual([
      ["Weakened", "Weakening", false], ["Immobilized", "Immobilizing", false],
    ]);
    crossbow.data.system.activities = {
      restricted: { type: "attack", name: "Restriction: Virulent option" },
      weak: { type: "save", name: "Weakening" },
    };
    await crossbow.cleanup();
    expect(Object.keys(crossbow.data.system.activities)).toEqual(["weak"]);
    expect(crossbow.data.system.activities.weak.activation.type).toBe("special");
    expect(crossbow.data.system.activities.weak.visibility.requireMagic).toBe(true);
    expect(names(mod(ItemEnrichers.InjectorsCrossbow, "Injector's Crossbow"))).toEqual([]);
  });

  it("spends the troll armor's charges per hit point and the potion's regeneration on its riders", () => {
    const armor = mod(ItemEnrichers.HagStitchedTrollArmor, "Hag-Stitched Troll Armor (Hide)");
    expect(armor.activity).toMatchObject({ addConsumptionScalingMax: "10", addScalingMode: "amount" });
    expect(armor.activity.data.healing.custom).toEqual({ enabled: true, formula: "@scaling" });
    expect(armor.additionalActivities[0].overrides.addConsumptionScalingMax).toBe("@item.uses.value");
    // the charges drain whether or not the wearer is attuned
    expect(armor.additionalActivities[0].overrides.data.visibility).toEqual({ requireMagic: false });
    const potion = mod(ItemEnrichers.TrollbloodPotion, "Trollblood Potion");
    expect(potion.type).toBe("enchant");
    expect(potion.override.spendOwnQuantity).toBe(true);
    expect(potion.additionalActivities[0].build.healingPart.custom.formula).toBe("5");
    expect(potion.effects[0].midiChanges[0].value).toContain("damageRoll=5");
  });

  it("limits the between-worlds door to a short rest and opts in to the curse's disadvantage", async () => {
    const sword = mod(ItemEnrichers.SwordBetweenWorlds, "Rapier Between Worlds", "weapon");
    expect(names(sword)).toEqual(["Step Between Worlds", "Strike Between Worlds"]);
    expect(sword.effects[0].ac5eChanges[0].key).toBe("flags.automated-conditions-5e.save.disadvantage");
    expect(sword.effects[1].options).toMatchObject({ disabled: true });
    sword.data.system.activities = { door: { type: "cast", name: "Dimension Door (Rapier Between Worlds)" } };
    await sword.cleanup();
    expect(sword.data.system.activities.door.uses).toEqual({ spent: 0, max: "1", recovery: [{ period: "sr", type: "recoverAll", formula: "" }] });
    expect(names(mod(ItemEnrichers.SwordBetweenWorlds, "Sword Between Worlds"))).toEqual([]);
  });

  it("gives the worn Drakkenheim items their missing, restricted benefits", () => {
    const pendant = mod(ItemEnrichers.PendantOfPrismaticProtection, "Pendant of Prismatic Protection");
    expect(pendant.effects.map((hint: any) => hint.changes[0].value)).toEqual(["acid", "cold", "fire", "lightning", "poison"]);
    expect(pendant.effects.every((hint: any) => hint.options.transfer === false && hint.options.expiry === "sourceEnd")).toBe(true);
    const necromancer = mod(ItemEnrichers.NecromancersArmor, "Necromancer's Padded Armor", "armor");
    expect(effect(necromancer, "Necromancer's Armor: Proficiency").changes[0]).toMatchObject({ key: "system.traits.armorProf.value", value: "lgt" });
    const ward = effect(necromancer, "Necromancer's Armor: Undead Ward");
    expect(ward.options.disabled).toBe(true);
    expect(ward.changes.map((change: any) => change.value)).not.toContain("radiant");
    const club = mod(ItemEnrichers.GiantFemurClub, "Giant Femur Club (Storm Troll)", "weapon").effects[0];
    expect(club.ac5eChanges[0].value).toBe("opponentActor.creatureType.includes('giant')");
    const cape = mod(ItemEnrichers.HazewindCape, "Hazewind Cape").effects;
    expect(cape.map((hint: any) => Boolean(hint.ac5eOnly))).toEqual([true, false]);
    expect(cape[0].ac5eChanges[1].value).toMatch(/^optin; .*!riderStatuses\.charmed && !riderStatuses\.frightened$/);
    const talons = effect(mod(ItemEnrichers.TalonGloves, "Talon Gloves"), "Talon Gloves");
    expect(JSON.parse(talons.changes[1].value)).toMatchObject({ number: 1, denomination: 6, types: ["piercing"] });
    const bow = mod(ItemEnrichers.GhostSightBow, "Ghost Sight Bow", "weapon");
    expect(effect(bow, "Ghost Sight").options).toMatchObject({ transfer: false, expiry: "turnEnd", durationSeconds: null });
    const bowData: any = { type: "weapon", system: { damage: { base: { types: ["force"] } } } };
    bow.override.func({ enricher: { data: bowData } });
    expect(bowData.system.damage.base.types).toEqual(["piercing"]);
    expect(Object.values(bowData.flags.dnd5e.last)[0]).toEqual({ ammunition: "" });
    expect(bow.additionalActivities[1].overrides.data.midiProperties).toEqual({ otherActivityCompatible: false });
    expect(names(bow)).toEqual(["Spectral Shot", "Ghost Sight"]);
    expect(bow.additionalActivities[0].overrides.data.visibility).toEqual({ requireMagic: true });
  });

  it("gives the Grim Hollow gear its throws, nets and shields", async () => {
    const bomb = gh(ItemEnrichers.FireBomb, "Fire Bomb");
    expect(bomb.override.spendOwnQuantity).toBe(true);
    expect(bomb.additionalActivities ?? []).toEqual([]);
    expect(bomb.activity.activationCondition).toContain("half the rolled damage");
    const tower = gh(ItemEnrichers.TowerShieldGrimHollow, "Tower Shield (Grim Hollow)");
    expect(effect(tower, "Tower Shield: Set").statuses).toEqual(["coverThreeQuarters"]);
    expect(effect(tower, "Tower Shield").options).toMatchObject({ transfer: true, durationSeconds: null, expiry: null });
    const net = gh(ItemEnrichers.IronNet, "Iron Net");
    expect(net.override.data.system.uses).toEqual({ max: "", spent: 0, recovery: [] });
    const entangling = gh(ItemEnrichers.GrimHollowEntanglingWeapon, "Gladiator Net", "weapon");
    expect(entangling.keepParsedActivities).toBe(true);
    expect(names(entangling)).toEqual(["Escape the Weapon"]);
    entangling.data.system.activities = {
      save: { type: "save", name: "Save" },
      escape: { type: "check", name: "Escape the Weapon", check: { ability: "str", associated: ["ath"] } },
    };
    await entangling.cleanup();
    expect(entangling.data.system.activities.save).toMatchObject({ name: "Entangle", activation: { type: "bonus" } });
    expect(entangling.data.system.activities.escape.check).toEqual({ ability: "", associated: ["ath", "acr"] });
    const buckler = gh(ItemEnrichers.BucklerGrimHollow, "Buckler (Grim Hollow)", "armor");
    expect(buckler.additionalActivities[0].overrides.data.damage.parts[0].bonus).toBe("@mod");
    expect(gh(ItemEnrichers.Noisemaker, "Noisemaker").override.data.system.uses).toEqual({ max: "", spent: 0, recovery: [] });
    const concealed = gh(ItemEnrichers.ConcealedBlade, "Concealed Blade");
    expect(concealed.effects[0].ac5eChanges[0].value).toContain("optin");
    expect(names(concealed)).toEqual(["Concealed Blade Strike"]);
    expect(concealed.additionalActivities[0].overrides.data.attack.bonus).toBe("@attributes.prof - @item.prof.flat");
    expect(concealed.activity.data.midiProperties).toEqual({ otherActivityCompatible: false });
  });

  it("gates the attuned-only dice of the crimson blades and the giant femur club", async () => {
    const club = named(ItemEnrichers.GiantFemurClub, "Giant Femur Club (Storm Troll)", 196, {
      canAttune: true,
      grantedModifiers: [{ type: "damage", subType: "lightning", restriction: "", dice: { diceCount: 2, diceValue: 6 } }],
    }, "weapon");
    expect(club.activity.data.damage).toEqual({ includeBase: true, parts: [] });
    const dust = effect(club, "Giant Femur Club: Troll Dust");
    expect(dust.type).toBe("enchant");
    expect(dust.changes[0].value).toContain("2d6[lightning]");
    expect(JSON.stringify(dust.changes[0])).toContain("item.attuned");
    const blade = mod(ItemEnrichers.CrimsonBlade, "Crimson Rapier", "weapon");
    blade.data.system.activities = {
      base: { type: "attack", name: "" },
      extra: { type: "attack", name: "Restriction: To non Construct or Undead creature hit with this weapon" },
    };
    await blade.cleanup();
    expect(blade.data.system.activities.extra).toMatchObject({ name: "Crimson Strike", visibility: { requireMagic: true } });
    expect(blade.data.system.activities.base.visibility).toBeUndefined();
  });

  it("rolls the cumbersome weapons with Strength and spends the fractal key once", () => {
    const data = attackData({ type: "attack", attack: { ability: "" } }, { type: "utility" });
    gh(ItemEnrichers.GrimHollowCumbersomeWeapon, "Flame Bellows", "weapon").override.func({ enricher: { data } });
    expect(data.system.activities.act0.attack.ability).toBe("str");
    expect((data.system.activities.act0 as any).activation.condition).toContain("without the feat, switch the attack ability to Dexterity");
    const key = mod(ItemEnrichers.FractalKey, "Fractal Key");
    expect(key.override.uses).toEqual({ spent: 0, max: "1", recovery: [] });
    expect(key.activity.addItemConsume).toBe(true);
  });

  it("clears the stray use on the prosthetics and stitching needle, and stitches with telepathy", () => {
    const prosthetics = gh(ItemEnrichers.Prosthetics, "Prosthetics");
    expect([prosthetics.activity.name, prosthetics.activity.noConsumeTargets]).toEqual(["Wear Prosthetic", true]);
    expect(prosthetics.override.data.system.uses).toEqual({ max: "", spent: 0, recovery: [] });
    const needle = gh(ItemEnrichers.StitchingNeedle, "Stitching Needle");
    expect([needle.activity.activationType, needle.activity.activationValue, needle.activity.noConsumeTargets]).toEqual(["minute", 10, true]);
    expect(needle.override.data.system.uses).toEqual({ max: "", spent: 0, recovery: [] });
    expect(effect(needle, "Mouth Stitched Shut").changes[0].key).toBe("system.traits.languages.communication.telepathy.value");
  });

  it("gives the later Drakkenheim items their activities and scoped bonuses", () => {
    const potion = mod(ItemEnrichers.VampireBloodPotion, "Vampire Blood Potion", "potion");
    expect(potion.activity.data.duration).toMatchObject({ value: "1", units: "minute" });
    const vampire = effect(potion, "Vampire Blood");
    expect([vampire.options.durationSeconds, vampire.changes.length]).toEqual([60, 9]);
    expect(vampire.changes.map((change: any) => change.key)).toContain("system.abilities.dex.attack.roll.mode");
    const manual = mod(ItemEnrichers.ManualOfOccultAnatomy, "Manual of Occult Anatomy (Very Rare)");
    expect(manual.effects.map((hint: any) => hint.name)).toEqual([
      "Manual of Occult Anatomy", "Manual of Occult Anatomy: Warlock Spell DCs", "Manual of Occult Anatomy: Warlock Spell DCs",
    ]);
    expect(manual.effects[1].ac5eChanges[0].value).toContain("bonus=2");
    expect(manual.effects[2].options.disabled).toBe(true);
    expect(mod(ItemEnrichers.ManualOfOccultAnatomy, "Manual of Occult Anatomy").effects).toEqual([]);
    const armor = mod(ItemEnrichers.InexhaustibleArmor, "Inexhaustible Chain Mail", "armor");
    expect([armor.type, armor.activity.activationType, armor.activity.data.visibility.requireMagic]).toEqual(["heal", "special", true]);
    expect(mod(ItemEnrichers.ScrollOfSpellPower, "Scroll of Spell Power", "scroll").activity.addItemConsume).toBe(true);
    expect(names(mod(ItemEnrichers.ScythedArmBlades, "Scythed Arm Blades", "weapon"))).toEqual(["Nick (Paired Blades)"]);
    const stew = mod(ItemEnrichers.DrakkenheimConditionItem, "Everhot Stew Pot");
    expect(stew.type).toBe("heal");
    expect(stew.activity.data.healing).toMatchObject({ bonus: "10", types: ["temphp"] });
    expect(stew.activity.data.target.affects.count).toBe("3");
    expect(stew.effects[0].name).toBe("Valor (1d4)");
  });

});

describe("small partner books item pass, tenth set (2026-12-07)", () => {

  const gh = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) =>
    named(Enricher, name, 208, definition, parsingType);

  it("puts a drug's dose and addiction on the Consume card and saves against a craving", () => {
    const aether = gh(ItemEnrichers.AetherBlood, "Aether Blood", "consumable");
    expect(aether.activity).toMatchObject({ name: "Consume", targetSelf: true });
    // an instant Consume, so dnd5e does not stamp the dose's minute on the addiction
    expect(aether.activity.data.duration).toMatchObject({ units: "inst", override: true });
    expect(names(aether)).toEqual(["Craving"]);
    expect(aether.additionalActivities[0].build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "10" } });
    const effects = aether.effects.map((candidate: any) => [candidate.name ?? null, candidate.activityMatch]);
    expect(effects).toEqual([[null, "Consume"], ["Aether Blood: Addicted", "Consume"], ["Aether Blood: Lethargic", "Craving"]]);
    const addicted = effect(aether, "Aether Blood: Addicted");
    expect(addicted.options).toMatchObject({ transfer: false, durationSeconds: null });
    expect(addicted.options.description).toContain("30 days");
    expect(addicted.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.attack.advantage");
    // Dreams Leaves has no craving save, and its Insight reroll lasts to the next Long Rest
    const leaves = gh(ItemEnrichers.DreamsLeaves, "Dreams Leaves", "consumable");
    expect(names(leaves)).toEqual([]);
    expect(effect(leaves, "Dreams Leaves: Insight").options.expiry).toBe("longRest");
  });

  it("runs Bliss as a self-enchant whose rush and comedown outlive the pellet", () => {
    const bliss = gh(ItemEnrichers.Bliss, "Bliss", "consumable");
    expect(bliss.activity.name).toBe("Ingest");
    expect(bliss.activity.data.duration).toMatchObject({ units: "spec", special: "1d4 hours" });
    expect(names(bliss)).toEqual(["Bliss Rush", "Comedown", "Comedown: Exhaustion"]);
    expect(bliss.additionalActivities[0].overrides.data.healing).toMatchObject({ number: 3, denomination: 10, types: ["temphp"] });
    expect(bliss.additionalActivities[1].overrides.data.save).toMatchObject({ ability: ["con"], dc: { formula: "15" } });
    const enchant = bliss.effects.find((candidate: any) => candidate.type === "enchant");
    expect(JSON.stringify(enchant)).toContain(itemActivityId("Bliss Rush"));
    // the comedown runs after the enchantment ends, so it is not a rider, and raises Exhaustion by spending
    expect(JSON.stringify(enchant)).not.toContain(itemActivityId("Comedown"));
    expect(bliss.effects.some((candidate: any) => candidate.name === "Bliss: Comedown")).toBe(false);
    expect(bliss.additionalActivities[2].overrides.noConsumeTargets).toBe(false);
    expect(bliss.additionalActivities[2].overrides.additionalConsumptionTargets)
      .toEqual([{ type: "attribute", target: "attributes.exhaustion", value: "-1", scaling: { mode: "", formula: "" } }]);
    // an unequippable consumable, so the active rider effect is not suppressed
    expect(bliss.documentStub).toMatchObject({ documentType: "consumable", systemType: { value: "food" } });
  });

  it("puts the weapons' critical range and dice on their attacks", async () => {
    const malleus = gh(ItemEnrichers.MalleusMacabre, "Malleus Macabre", "weapon");
    malleus.data.system.activities = {
      base: { type: "attack", name: "" },
      extra: { type: "attack", name: "Restriction: Critical Hit" },
    };
    await malleus.cleanup();
    expect(Object.keys(malleus.data.system.activities)).toEqual(["base"]);
    expect(malleus.data.system.activities.base.attack.critical.threshold).toBe(19);
    expect(malleus.data.system.activities.base.activation.condition).toContain("17-20");
    expect(JSON.parse(effect(malleus, "Malleus Macabre: Cursed").changes[0].conditions)[1]).toMatchObject({ o: "NOT" });
    expect(malleus.data.system.damage.base.bonus).toBe("4");
    expect(malleus.data.system.critical).toBeUndefined();
    const tusk = gh(ItemEnrichers.CorruptedTuskDagger, "Corrupted Tusk-Dagger", "weapon");
    tusk.data.system.activities = { base: { type: "attack", name: "" }, stun: { type: "save", name: "Corrupted Stun" } };
    await tusk.cleanup();
    expect(tusk.data.system.activities.base.damage.critical.bonus).toBe("2d4");
    expect(tusk.data.system.activities.stun.damage).toBeUndefined();
  });

  it("gives blessed and shadowsteel weapons their hit saves and the family roots nothing", async () => {
    // the items audit manifest pins the Returning Club to this enricher over the "Returning " hint
    const club = gh(ItemEnrichers.TormachsBlessedWeapon, "Tormach's Blessed Returning Club", "weapon", {
      properties: [{ name: "Returning" }],
    });
    expect(names(club)).toEqual(["Tormach's Blessing", "Dawn Blessing Roll"]);
    const catchpole = gh(ItemEnrichers.TormachsBlessedWeapon, "Tormach's Blessed Catchpole", "weapon", {
      properties: [{ name: "Entangling" }],
    });
    expect(names(catchpole)).toEqual(["Tormach's Blessing", "Dawn Blessing Roll", "Entangle", "Escape the Weapon"]);
    expect(club.additionalActivities[0].build.saveOverride).toMatchObject({ ability: ["str"], dc: { formula: "15" } });
    expect(club.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(effect(club, "Tormach's Blessing: Prone").statuses).toEqual(["Prone"]);
    const root = named(ItemEnrichers.TormachsBlessedWeapon, "Tormach's Blessed Weapon", 208, {}, "ammunition");
    root.data.type = "consumable";
    expect(root.additionalActivities).toEqual([]);
    expect(root.effects).toEqual([]);

    const blade = gh(ItemEnrichers.ShadowsteelWeapon, "Shadowsteel Scimitar", "weapon");
    expect(names(blade)).toEqual(["Shadowsteel Agony", "Shadowsteel Backlash"]);
    expect(blade.additionalActivities.every((activity: any) => activity.overrides.data.visibility.requireMagic)).toBe(true);
    expect(effect(blade, "Shadowsteel Agony: Stunned").options).toMatchObject({ durationSeconds: 12, expiry: "targetEnd" });
    expect(blade.additionalActivities[0].overrides.data.duration).toMatchObject({ units: "inst" });
    const breakers = blade.effects.filter((candidate: any) => candidate.name === "Shadowsteel: Armor Breaker");
    expect(breakers.map((candidate: any) => [Boolean(candidate.ac5eOnly), Boolean(candidate.options.disabled)])).toEqual([[true, false], [false, true]]);
    expect(breakers[0].ac5eChanges[0].value).toContain("opponentActor.hasArmorHeavy");
  });

  it("plants the pharazorthok sprout for truesight before it grows into a hostile roper", () => {
    expect(findSRDItemSummon("Pharazorthok Sprout")).toMatchObject({ placement: "additional", uncontrolled: true, profiles: [{ creature: "Roper" }] });
    const sprout = gh(ItemEnrichers.PharazorthokSprout, "Pharazorthok Sprout");
    expect(sprout).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(sprout.activity.name).toBe("Plant Sprout");
    const [growth] = sprout.additionalActivities;
    expect(growth.build.activationOverride).toMatchObject({ type: "special" });
    expect(growth.overrides.data.range).toMatchObject({ units: "spec", special: "The sprout's space" });
    expect(effect(sprout, "Pharazorthok Sprout: Truesight").changes[0]).toMatchObject({ key: "system.attributes.senses.ranges.truesight", value: "30" });
  });

  it("transforms the cloak's wearer and enchants unarmed strikes from the star metal ring", () => {
    const cloak = gh(ItemEnrichers.CloakOfTherianthropy, "Cloak of Therianthropy");
    expect(cloak.type).toBe("transform");
    expect(cloak.activity.data.profiles.map((profile: any) => profile.name)).toEqual(["Wolf#4775850", "Eagle#5194979", "Seal#1123121"]);
    expect(cloak.activity.data.duration).toMatchObject({ value: "1", units: "hour", concentration: false });
    const ring = gh(ItemEnrichers.StarMetalRing, "Star Metal Ring");
    expect(effect(ring, "Star Metal Strikes").changes.map((change: any) => [change.key, change.value, change.priority]))
      .toEqual([["name", "{} (Star Metal)", 30], ["system.properties", "mgc", 30], ["system.damage.base.types", "force", 30]]);
  });

  it("splits Dämglesvir's tiers and drops its restricted attacks", async () => {
    const sword = gh(ItemEnrichers.Damglesvir, "Dämglesvir", "weapon");
    expect(names(sword)).toEqual(["Unmending", "Sweeping Strike", "Sword's Toll", "Slay", "Atrophy"]);
    expect(sword.additionalActivities[2].overrides.data.damage.parts[0]).toMatchObject({ custom: { enabled: true, formula: "1" }, types: ["maximum"] });
    expect(sword.additionalActivities[3].build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "20" } });
    expect(effect(sword, "Aspirant").changes.map((change: any) => change.key))
      .toEqual(["system.rolls.damage.mwak.bonus", "system.rolls.damage.rwak.bonus", "system.abilities.con.save.roll.mode"]);
    expect(effect(sword, "Dämglesvir: Unmending").changes[0]).toMatchObject({ key: "system.traits.di.value", value: "healing" });
    sword.data.system.activities = {
      base: { type: "attack", name: "" },
      extra: { type: "attack", name: "Restriction: Aspirant" },
    };
    await sword.cleanup();
    expect(Object.keys(sword.data.system.activities)).toEqual(["base"]);
  });

  it("casts the orb's spells for charges and points its curse's Phantasmal Killer at the holder", async () => {
    const eye = gh(ItemEnrichers.UlmyrsEye, "Ulmyr's Eye");
    expect(eye.activity.name).toBe("Restless Dreams");
    expect(names(eye)).toEqual(["Twist Fate", "Cast a Prepared Spell", "Phantasmal Killer"]);
    const cast = (name: string, extra: Record<string, any> = {}) => ({
      type: "cast",
      name,
      spell: { uuid: "", spellbook: true },
      consumption: { targets: [] },
      ...extra,
    });
    eye.data.system.activities = {
      a: cast("Foresight"),
      b: cast("Phantasmal Killer"),
      c: cast("Guidance"),
    };
    await eye.cleanup();
    const { a, b, c } = eye.data.system.activities;
    expect(a.duration).toMatchObject({ value: "1", units: "hour" });
    expect(a.uses).toMatchObject({ max: "1" });
    expect(b.target.affects.type).toBe("self");
    expect(b.activation.type).toBe("special");
    expect(c.consumption.targets).toEqual([]);
  });

  it("curses the sorcerer king's wielder with Disadvantage on other weapons and shields the mausgeist cloak's saves", async () => {
    const staff = gh(ItemEnrichers.StaffOfTheSorcererKing, "Staff of the Sorcerer King", "weapon");
    const cursed = effect(staff, "Staff of the Sorcerer King: Cursed");
    // applied by Cursed and kept until the curse is broken, not suppressed when the staff is unequipped
    expect(cursed).toMatchObject({ activityMatch: "Cursed", options: { transfer: false } });
    const [curse] = cursed.changes;
    expect(curse).toMatchObject({ key: "attack", type: "dnd5e.advantage", value: "-1" });
    expect(JSON.parse(curse.conditions)[1]).toMatchObject({ o: "NOT", v: { k: "item.identifier" } });
    expect(names(staff)).toEqual(["Midnight Curse", "Cursed", "Rise as a Wight"]);
    // the lost maximum outlasts rests, so an applied effect rather than maximum damage
    expect(staff.additionalActivities[0].overrides.data.damage.parts).toEqual([]);
    expect(effect(staff, "Staff of the Sorcerer King: Withered")).toMatchObject({ activityMatch: "Midnight Curse", options: { transfer: false } });
    expect(effect(staff, "Staff of the Sorcerer King: Withered").changes[0]).toMatchObject({ key: "system.attributes.hp.tempmax", value: "-10" });
    expect(JSON.parse(curse.conditions)[2]).toMatchObject({ o: "NOT", v: { v: "unarmed-strike" } });
    staff.data.system.activities = { base: { type: "attack", attack: { type: { value: "ranged", classification: "weapon" } } } };
    await staff.cleanup();
    expect(staff.data.system.activities.base.attack.type.value).toBe("");

    const cloak = gh(ItemEnrichers.CloakOfTheMausgeist, "Cloak of the Mausgeist");
    const protection = cloak.effects.filter((candidate: any) => candidate.name === "Cloak of the Mausgeist: Magic Protection");
    // without midi effects built: AC5e, else the disabled native fallback
    expect(protection.map((candidate: any) => [Boolean(candidate.midiOnly), Boolean(candidate.ac5eOnly), Boolean(candidate.options.disabled)]))
      .toEqual([[false, true, false], [false, false, true]]);
    expect(protection[0].ac5eChanges[0].value).toBe("isSpell || isMagical");
    expect(protection.some((candidate: any) => candidate.midiNever)).toBe(false);

    const orbs = gh(ItemEnrichers.ThoughtTalkerOrbs, "Thought Talker Orbs");
    expect(orbs.activity).toMatchObject({ name: "Activate the Orbs", noTemplate: true });
    expect(names(orbs)).toEqual(["Thought Capture"]);
    expect(orbs.additionalActivities[0].build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "13" } });
    expect(orbs.additionalActivities[0].build.rangeOverride).toMatchObject({ units: "spec" });
  });

  it("raises Exhaustion by spending it once the potions end, not with a rider status", () => {
    const sharing = gh(ItemEnrichers.PotionOfLifeSharing, "Potion of Life Sharing", "potion");
    const spent = sharing.additionalActivities.find((activity: any) => activity.init.name === "Spent Vigor");
    expect(spent.overrides.noConsumeTargets).toBe(false);
    expect(spent.overrides.additionalConsumptionTargets[0]).toMatchObject({ type: "attribute", target: "attributes.exhaustion", value: "-1" });
    const sharingEnchant = sharing.effects.find((candidate: any) => candidate.type === "enchant");
    expect(JSON.stringify(sharingEnchant)).not.toContain(itemActivityId("Spent Vigor"));
    expect(sharing.effects.flatMap((candidate: any) => candidate.statuses ?? [])).not.toContain("Exhaustion");

    const relentless = gh(ItemEnrichers.PotionOfRelentlessness, "Potion of Relentlessness", "potion");
    const reckoning = relentless.additionalActivities.find((activity: any) => activity.init.name === "Reckoning: Exhaustion");
    expect(reckoning.overrides.additionalConsumptionTargets[0])
      .toMatchObject({ target: "attributes.exhaustion", value: "-1", scaling: { mode: "amount", formula: "-1" } });
    expect(reckoning.overrides.addConsumptionScalingMax).toBe("6");
    expect(relentless.effects.flatMap((candidate: any) => candidate.statuses ?? [])).not.toContain("Exhaustion");
  });

  it("throws the bombs from the stack and casts the single-use spells of the small items", async () => {
    for (const Enricher of [ItemEnrichers.ResuscitationBomb, ItemEnrichers.MagebaneBomb]) {
      expect(gh(Enricher, "Bomb", "consumable").override).toEqual({ spendOwnQuantity: true });
    }
    // instant throws, so no effect tracks them
    for (const Enricher of [ItemEnrichers.GrenadeOfRemorse, ItemEnrichers.SizzlingSerum]) {
      expect(gh(Enricher, "Bomb", "consumable").override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
    }
    expect(gh(ItemEnrichers.SizzlingSerum, "Sizzling Serum", "consumable").activity.targetType).toBe("creatureOrObject");

    const token = gh(ItemEnrichers.QueensToken, "Queen's Token");
    expect(token.override.uses).toMatchObject({ max: "1" });
    const wash = gh(ItemEnrichers.HogsWash, "Hogs' Wash", "consumable");
    wash.data.system.activities = { cast: { type: "cast", name: "Remove Curse", spell: { uuid: "" } } };
    await wash.cleanup();
    expect(wash.data.system.activities.cast.range).toMatchObject({ units: "self", override: true });
    expect(wash.data.system.activities.cast.target.affects.type).toBe("self");

    const net = gh(ItemEnrichers.LivingNet, "Living Net", "weapon");
    expect(net.activity.data.save).toMatchObject({ ability: ["dex"], dc: { calculation: "dex" } });
    expect(effect(net, "Living Net").statuses).toEqual(["Restrained"]);
    net.data.system.activities = { escape: { type: "check", name: "Escape" } };
    await net.cleanup();
    expect(net.data.system.activities.escape.check).toMatchObject({ ability: "str", associated: ["ath"], dc: { formula: "15" } });

    expect(effect(gh(ItemEnrichers.CrimsonMist, "Crimson Mist", "consumable"), "Crimson Mist").options.durationSeconds).toBe(60);
    const collar = gh(ItemEnrichers.CollarOfTheUndead, "Collar of the Undead");
    expect(collar.activity.name).toBe("Raise the Dead");
    expect(names(collar)).toEqual(["Command the Undead", "Soul Slips Away"]);
  });

  it("centers the mace's Cloudkill on the wielder and notes the crown's shared master use", async () => {
    const malleus = gh(ItemEnrichers.MalleusMacabre, "Malleus Macabre", "weapon");
    malleus.data.system.activities = { cast: { type: "cast", name: "Cloudkill", spell: { uuid: "" } } };
    await malleus.cleanup();
    expect(malleus.data.system.activities.cast.range).toMatchObject({ units: "self" });
    expect(malleus.data.system.activities.cast.target.template).toMatchObject({ type: "sphere", size: "20" });
    // only after a low Kokela's Wrath roll, so not a free spellbook cast
    expect(malleus.data.system.activities.cast.spell.spellbook).toBe(false);
    expect(malleus.data.system.activities.cast.activation).toMatchObject({ type: "special" });
    expect(effect(malleus, "Malleus Macabre: Cursed")).toMatchObject({ activityMatch: "Cursed", options: { transfer: false } });

    const crown = gh(ItemEnrichers.IndoriussCrown, "Indorius's Crown");
    crown.data.system.activities = {
      stun: { type: "cast", name: "Power Word Stun", spell: { uuid: "" }, consumption: { targets: [] } },
      dominate: { type: "cast", name: "Dominate Monster", spell: { uuid: "" }, consumption: { targets: [] } },
    };
    await crown.cleanup();
    for (const activity of Object.values(crown.data.system.activities) as any[]) {
      expect(activity.activation).toMatchObject({ type: "action", override: true });
      expect(activity.activation.condition).toContain("neither can be cast again");
    }
  });

});

describe("small partner books item pass, eleventh set (2026-12-07)", () => {

  const nl = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) =>
    named(Enricher, name, 238, definition, parsingType);
  const cast = (name: string) => ({ type: "cast", name, spell: { properties: ["vocal", "somatic", "material"] } });

  it("eats a honey as a self-enchantment whose cast keeps one use of its own", async () => {
    const bear = nl(ItemEnrichers.HoneyOfTheSacredBear, "Honey of the Sacred Bear", "consumable");
    expect(bear.type).toBe("enchant");
    expect(bear.activity).toMatchObject({ name: "Eat", activationType: "bonus" });
    const [benefit, enchant] = bear.effects;
    expect(benefit.data._id).toBe("ddbHoneySacrdBer");
    expect(benefit.options).toMatchObject({ transfer: true, durationSeconds: null });
    expect(benefit.changes[0].key).toMatch(/abilities\.str\.check/);
    expect(enchant).toMatchObject({ type: "enchant", activityMatch: "Eat" });
    expect(enchant.data.flags.ddbimporter.effectRiders).toEqual(["ddbHoneySacrdBer"]);
    // the cast spends the honey's own use: no maximum until the enchantment raises it, restored by each Eat
    expect(bear.override).toMatchObject({ spendOwnQuantity: true, retainUseSpent: true, data: { system: { uses: { spent: 0, max: "0" } } } });
    expect(enchant.changes.at(-1)).toMatchObject({ key: "system.uses.max", value: "1", type: "override" });
    bear.data.system = { activities: { e: { type: "enchant", name: "Eat", consumption: { targets: [{ type: "material", value: "1" }] } }, a: cast("Heroism (Honey of the Sacred Bear)") } };
    bear.data.effects = [{ system: { changes: [{ key: "system.activities.e.consumption.targets.0.value", type: "override", value: "0" }] } }];
    await bear.cleanup();
    // End Honey restores nothing
    expect(bear.data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.activities.e.consumption.targets.0.value", "system.activities.e.consumption.targets.1.value"]);
    const heroism = bear.data.system.activities.a;
    expect(heroism.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(heroism.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(bear.data.system.activities.e.consumption.targets.map((target: any) => [target.type, target.value])).toEqual([["material", "1"], ["itemUses", "-1"]]);
    expect(heroism.spell.properties).toContain("concentration");
    expect(heroism.target.affects.type).toBe("self");
    const defender = nl(ItemEnrichers.DefenderHoney, "Defender Honey", "consumable");
    expect(names(defender)).toEqual(["Interpose"]);
    expect(defender.effects[1].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Interpose")]);
    const portent = nl(ItemEnrichers.PotionOfNearDeathPortent, "Potion of Near-Death Portent", "consumable").additionalActivities[0];
    expect(portent.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] } } });
  });

  it("disables the Jarlpact Benefit and sets the rings' charges and cast levels", async () => {
    const tempest = nl(ItemEnrichers.RingOfTheTempestJarl, "Ring of the Tempest Jarl");
    expect(effect(tempest, "Jarlpact Benefit").options).toMatchObject({ transfer: true, disabled: true });
    expect(tempest.activity).toMatchObject({ name: "Storm Strike", addItemConsume: true, itemConsumeValue: "2" });
    expect(effect(tempest, "Storm Strike: Blinded")).toMatchObject({ activityMatch: "Storm Strike", options: { expiry: "sourceStart" } });
    const glacial = nl(ItemEnrichers.RingOfTheGlacialJarl, "Ring of the Glacial Jarl");
    expect(effect(glacial, "War Cry").ac5eChanges[0].value).toMatch(/^optin; effectOriginTokenId !== tokenId;/);
    const cragtop = nl(ItemEnrichers.RingOfTheCragtopJarl, "Ring of the Cragtop Jarl");
    expect(effect(cragtop, "Ring of the Cragtop Jarl").ac5eChanges[0].value).toContain("item.identifier !== 'unarmed-strike'");
    const forge = nl(ItemEnrichers.RingOfTheForgefireJarl, "Ring of the Forgefire Jarl");
    forge.data.system = { activities: { a: cast("Burning Hands (Ring of the Forgefire Jarl)"), b: cast("Heat Metal (Ring of the Forgefire Jarl)") } };
    await forge.cleanup();
    expect([forge.data.system.activities.a.spell.level, forge.data.system.activities.b.spell.level]).toEqual([4, 4]);
  });

  it("gives the dagger's frost giant a dawn use and drops its restricted attack", async () => {
    expect(findSRDItemSummon("Titancall Dagger")).toMatchObject({ placement: "additional", profiles: [{ creature: "Frost Giant" }] });
    expect(findSRDItemSummon("Feather Token (Raven)")).toMatchObject({ placement: "primary", profiles: [{ creature: "Raven" }] });
    const dagger = nl(ItemEnrichers.TitancallDagger, "Titancall Dagger", "weapon");
    expect(dagger).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    const [summon] = dagger.additionalActivities;
    expect(summon.init.name).toBe("Summon Frost Giant");
    expect(summon.build.activationOverride).toMatchObject({ type: "bonus", condition: expect.stringMatching(/^You hit a creature with this Dagger/) });
    expect(summon.overrides).toMatchObject({ addActivityConsume: true, noConsumeTargets: false });
    expect(summon.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    dagger.data.system = { activities: { a: { type: "attack", name: "Restriction: +2 to damage rolls" }, b: { type: "attack", name: "Attack" } } };
    await dagger.cleanup();
    expect(Object.keys(dagger.data.system.activities)).toEqual(["b"]);
  });

  it("keeps the ravens' cone and spends hit dice on the hollow eye's casts", async () => {
    const swarm = nl(ItemEnrichers.RavenflightAxe, "Ravenflight Axe", "weapon").additionalActivities[1];
    expect(swarm.init.name).toBe("Swarm Attack");
    expect(swarm.overrides).toMatchObject({ noTemplate: false, addItemConsume: true });
    expect(swarm.build.targetOverride.template).toMatchObject({ type: "cone", size: "60" });
    const eye = nl(ItemEnrichers.HollowEye, "Hollow Eye");
    expect(eye.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    eye.data.system = { activities: { a: cast("Arcane Eye (Hollow Eye)") } };
    await eye.cleanup();
    expect(eye.data.system.activities.a.uses.max).toBe("");
    expect(eye.data.system.activities.a.consumption.targets.map((target: any) => [target.type, target.target]))
      .toEqual([["itemUses", ""], ["hitDice", "smallest"]]);
  });

  it("throws the snaerispear for its own die and keeps the vial's effects on Apply's card", async () => {
    const thrown = { properties: [{ name: "Finesse", notes: "" }, { name: "Thrown", notes: "Does 1d8 damage when thrown" }], damageType: "Piercing", range: 30, longRange: 90 };
    const [spear] = nl(ItemEnrichers.Snaerispear, "Snaerispear", "weapon", thrown).additionalActivities;
    expect(spear.init.name).toBe("Thrown");
    expect(spear.build).toMatchObject({ generateAttack: true, generateRange: false });
    const thrownSpear = nl(ItemEnrichers.Snaerispear, "Snaerispear", "weapon", thrown);
    await thrownSpear.cleanup();
    expect(thrownSpear.data.flags.dnd5e.last[itemActivityId("Thrown")].attackMode).toBe("thrown");
    expect(names(nl(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal", "weapon", thrown))).toContain("Thrown");
    // Returning from 5th level, as a level-gated enchantment change
    const tordalfr = nl(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal", "weapon", thrown);
    const returning = tordalfr.effects[0].changes.find((change: any) => change.key === "system.properties");
    expect(returning).toMatchObject({ value: "ret", conditions: expect.stringContaining("details.level") });
    expect(tordalfr.override.data.system).toBeUndefined();
    // DDB's Lv. 1 record is built on the Atgeir: it takes the Snaerispear's data and Thrown attack
    const atgeir = nl(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal (Lv. 1)", "weapon", { type: "Atgeir", damageType: "Piercing", properties: [] });
    expect(atgeir.override.data.system).toMatchObject({ type: { baseItem: "snaerispear" }, properties: ["fin", "thr", "mgc"], range: { value: 30, long: 90 } });
    expect(names(atgeir)).toContain("Thrown");
    await atgeir.cleanup();
    expect(atgeir.data.flags.dnd5e.last[itemActivityId("Thrown")].attackMode).toBe("thrown");
    expect(spear.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, bonus: "@mod", types: ["piercing"] });
    const iced = nl(ItemEnrichers.IcedSteel, "Iced Steel Snaerispear", "weapon", thrown);
    iced.data.type = "weapon";
    expect(iced.additionalActivities[0].overrides.data.damage.parts[0].types).toEqual(["piercing", "cold"]);
    expect(nl(ItemEnrichers.IcedSteel, "Iced Steel Seax", "weapon", { damageType: "Slashing", properties: [] }).additionalActivities).toBeNull();
    const unguent = nl(ItemEnrichers.TrollkinUnguent, "Trollkin Unguent", "consumable");
    expect(unguent.additionalActivities ?? []).toEqual([]);
    expect(unguent.effects.map((candidate: any) => candidate.activityMatch)).toEqual(["Apply", "Apply"]);
    expect(unguent.activity).toMatchObject({ targetType: "creature", data: { range: { units: "touch" } } });
    const horn = nl(ItemEnrichers.EinherjarsDrinkingHorn, "Einherjar's Drinking Horn");
    expect(names(horn)).toEqual(["Feast", "Remove Exhaustion"]);
    expect(horn.additionalActivities[0].overrides.additionalConsumptionTargets).toBeUndefined();
    expect(horn.additionalActivities[1].overrides.additionalConsumptionTargets).toMatchObject([{ type: "attribute", target: "attributes.exhaustion", value: "1" }]);
    const mug = nl(ItemEnrichers.MugOfFriendship, "Mug of Friendship");
    expect(names(mug)).toEqual(["Drunk"]);
    expect(mug.effects.map((candidate: any) => candidate.activityMatch)).toEqual(["Drunk", undefined]);
    expect(mug.effects[1]).toMatchObject({ ac5eNever: true, options: { transfer: true, disabled: true } });
    expect(nl(ItemEnrichers.RingOfSurtr, "Ring of Surtr").activity.data.target.affects.type).toBe("object");
    expect(nl(ItemEnrichers.SaltOfThawing, "Salt of Thawing").activity.data.target.template).toMatchObject({ type: "square", size: "5" });
  });

  it("files the talharpa as a musical instrument and gives the bracelet six claws", () => {
    expect(nl(ItemEnrichers.Talharpa, "Talharpa", "gear").documentStub)
      .toEqual({ documentType: "tool", parsingType: "tool", systemType: { value: "music" } });
    const bracelet = nl(ItemEnrichers.SlipBaneBracelet, "Slip-Bane Bracelet");
    expect(bracelet.activity).toMatchObject({ name: "Break Fall", activationType: "reaction", addItemConsume: true });
    expect(bracelet.override.uses.max).toBe("6");
  });

});

describe("Obojima: Tales from the Tall Grass item pass, batch 1 (2026-12-07)", () => {

  const ob = (Enricher: TEnricher, name: string, parsingType = "consumable") => named(Enricher, name, 160, {}, parsingType);

  it("drinks the lasting potions as self-enchantments revealing their follow-ups", () => {
    const blessing = ob(ItemEnrichers.BlessingOfTheMoonSpirit, "Blessing of the Moon Spirit");
    expect(blessing.type).toBe("enchant");
    expect(blessing.activity).toMatchObject({ name: "Drink", data: { enchant: { self: true }, duration: { units: "perm" } } });
    expect(names(blessing)).toEqual(["Hit Point Increase", "Moonlight Renewal"]);
    const [benefit, enchant] = blessing.effects;
    expect(benefit.changes).toEqual([expect.objectContaining({ key: "system.attributes.hp.bonuses.overall", value: "0" })]);
    expect(enchant.data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Hit Point Increase"), itemActivityId("Moonlight Renewal")]);
    const renewal = blessing.additionalActivities[1].overrides;
    expect(renewal.additionalConsumptionTargets).toEqual([expect.objectContaining({ type: "hitDice", value: "3" })]);
    expect(renewal.data.uses).toMatchObject({ max: "1", recovery: [{ period: "lr" }] });

    const torch = ob(ItemEnrichers.BottledTorch, "Bottled Torch");
    expect(torch.activity.name).toBe("Uncork");
    expect(torch.additionalActivities[0].init).toMatchObject({ name: "Fiery Blade", type: "attack" });
    const chicken = ob(ItemEnrichers.ChickenChaser, "Chicken Chaser").additionalActivities[0].overrides;
    expect(chicken.data).toMatchObject({ uses: { max: "1", recovery: [] }, damage: { onSave: "half" }, target: { template: { type: "radius", size: "20" } } });
    expect(ob(ItemEnrichers.BowarksBombasticBeer, "Bowark's Bombastic Beer").additionalActivities[0].overrides.data.uses.max).toBe("7");
    expect(names(ob(ItemEnrichers.Candlecap, "Candlecap"))).toEqual(["Flaming Headbutt", "Flare Up"]);
    expect(ob(ItemEnrichers.Durability, "Durability").additionalActivities[0].overrides.data.healing).toMatchObject({ bonus: "10", types: ["temphp"] });
  });

  it("summons the book's creatures as blank profiles, the snake from the SRD table and the frog by id", () => {
    // the book's own monsters, by DDB id through the SRD summon table, with one key for both rulesets
    const slime = ob(ItemEnrichers.BottledSlime, "Bottled Slime").activity;
    expect(slime).toMatchObject({ name: "Throw", addItemConsume: true, profileKeys: [{ count: "1", name: "SRDCreatureSodaSlime" }] });
    expect(slime.summons.match.disposition).toBe(false);
    const muks = ob(ItemEnrichers.CarlaCackletoothsCorruptionCocktail, "Carla Cackletooth's Corruption Cocktail").activity;
    expect(muks).toMatchObject({ name: "Pour Out", addItemConsume: true, profileKeys: [{ count: "10", name: "SRDCreatureCorruptedMuk" }] });
    expect(muks.summons.match.disposition).toBe(true);
    expect(findSRDItemSummon("Carbonated Snake")).toMatchObject({ placement: "primary", uncontrolled: true, profiles: [{ creature: "Poisonous Snake" }] });
    const frog = ob(ItemEnrichers.DragonFrogTransmutation, "Dragon Frog Transmutation").activity.data;
    expect(frog.profiles[0].name).toBe("Elder Dragon Frog#5321998");
    expect(frog.settings.keep).toEqual(["hp"]);
  });

  it("throws the bombs and juices at range", () => {
    const bomb = ob(ItemEnrichers.BottledBomb, "Bottled Bomb").activity.data;
    expect(bomb).toMatchObject({ range: { value: "60" }, target: { template: { type: "sphere", size: "5" } }, damage: { onSave: "half" } });
    expect(ob(ItemEnrichers.DontHitMeJuice, "Don't Hit Me Juice").activity.data).toMatchObject({ range: { value: "30" }, save: { ability: ["wis"] } });
    const juice = ob(ItemEnrichers.DancingJuice, "Dancing Juice");
    expect(juice.activity.name).toBe("Coat Weapon");
    expect(juice.activity.data.enchant).toEqual({ self: true });
    expect(juice.effects[1].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Dancing Juice")]);
    // the coating takes the drink's hour, never the Convulsing sentence's turn-end expiry
    expect(juice.effects[0].options).toMatchObject({ durationSeconds: null, expiry: null });
    expect(juice.effects[1].options).toMatchObject({ expiry: null });
    expect(effect(juice, "Convulsing")).toMatchObject({ activityMatch: "Dancing Juice", options: { durationSeconds: null, expiry: "targetEnd" } });
    const bell = ob(ItemEnrichers.BellOfResonance, "Bell of Resonance", "wondrous").activity.data;
    expect(bell).toMatchObject({ range: { units: "self" }, target: { affects: { count: "" }, template: { type: "radius", size: "30" } } });
  });

  it("limits the one-off riders and the spent uses to what the text allows", () => {
    const flare = ob(ItemEnrichers.Candlecap, "Candlecap").additionalActivities[1].overrides;
    expect(flare).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] } } });
    const catspeed = ob(ItemEnrichers.Catspeed, "Catspeed");
    expect(catspeed.activity.data.duration).toMatchObject({ value: "24", units: "hour" });
    expect(catspeed.additionalActivities[0].overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1" } } });

    const breakfast = ob(ItemEnrichers.BreakfastInABottle, "Breakfast in a Bottle");
    expect(breakfast.override.data.system.uses).toEqual({ max: "4", recovery: [] });
    const exhausted = breakfast.additionalActivities[0];
    expect(exhausted.init.name).toBe("Eat a Serving: Exhausted");
    expect(exhausted.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(exhausted.overrides.additionalConsumptionTargets).toEqual([expect.objectContaining({ type: "attribute", target: "attributes.exhaustion", value: "1" })]);

    const pendant = ob(ItemEnrichers.CorruptedPendant, "Corrupted Pendant", "wondrous");
    expect(pendant.override.data.system.uses.recovery).toEqual([]);
    expect(pendant.activity.data.healing.custom.formula).toBe("floor(@attributes.hp.max / 3)");
    expect(pendant.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-1" });
    expect(pendant.additionalActivities[0].build.activationOverride).toMatchObject({ type: "hour", value: 1 });
  });

  it("grants the drunk benefits as timed effects", () => {
    const vigor = ob(ItemEnrichers.AstoundingVigor, "Astounding Vigor");
    expect(vigor.activity.data.healing).toMatchObject({ custom: { formula: "@attributes.hp.max" }, types: ["temphp"] });
    expect(effect(vigor, "Astounding Vigor").options.durationSeconds).toBe(86400);
    const demon = effect(ob(ItemEnrichers.Demonskin, "Demonskin"), "Demonskin").changes.map((change: any) => `${change.key}=${change.value}`);
    expect(demon).toEqual(expect.arrayContaining(["system.traits.dr.bypasses=mgc", "system.details.type.value=fiend"]));
    expect(effect(ob(ItemEnrichers.DisplacementField, "Displacement Field"), "Displacement Field").options).toMatchObject({ durationSeconds: null, expiry: "targetStart" });
    const claws = effect(ob(ItemEnrichers.ClawsOfTheCrabKing, "Claws of the Crab King"), "Claws of the Crab King");
    expect(claws.options.durationSeconds).toBe(60);
    expect(claws.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.skill.advantage", value: expect.stringContaining("skill.ath") });
    const feet = effect(ob(ItemEnrichers.DancingFeet, "Dancing Feet"), "Dancing Feet");
    expect(feet.changes.map((change: any) => change.key)).not.toContain("system.skills.prf.roll.bonus");
    expect(feet.ac5eChanges[0].value).toContain("bonus=5; optin; skill.prf");
  });

  it("flips Coin's Edge into a mundane dagger for good", () => {
    const coin = ob(ItemEnrichers.CoinsEdge, "Coin's Edge", "wondrous");
    expect(coin.documentStub).toMatchObject({ documentType: "weapon", systemType: { value: "improv" } });
    const changes = Object.fromEntries(effect(coin, "Dagger Form").changes.map((change: any) => [`${change.key}=${change.value}`, change.type]));
    expect(changes).toMatchObject({
      "system.type.baseItem=dagger": "override",
      "system.properties=-mgc": "add",
      "activities[enchant].visibility.level.max=0": "override",
    });
  });

  it("casts the Cube of Cubes spells at its DC and attack bonus, and sets the other fixed values", () => {
    const cube = ob(ItemEnrichers.CubeOfCubes, "Cube of Cubes", "wondrous");
    expect(names(cube)).toHaveLength(6);
    expect(cube.additionalActivities.every((cast: any) => cast.build.spellOverride.challenge.save === "15" && cast.build.spellOverride.challenge.attack === "7")).toBe(true);
    expect(ob(ItemEnrichers.DiversArmor, "Divers Armor", "armor").override.data.system.strength).toBe(18);
    expect(effect(ob(ItemEnrichers.DancingFeet, "Dancing Feet"), "Dancing Feet").changes)
      .toContainEqual(expect.objectContaining({ key: "system.abilities.dex.proficient", value: "1", type: "upgrade" }));
    const bat = ob(ItemEnrichers.CansecoBat, "Canseco Bat", "weapon");
    expect(bat.activity.data.attack.type).toEqual({ value: "melee", classification: "weapon" });
    const redirect = bat.additionalActivities[0];
    expect(redirect.overrides).toMatchObject({ activationType: "reaction", addItemConsume: true, itemConsumeValue: "1" });
    expect(redirect.overrides.data.attack.type).toEqual({ value: "melee", classification: "weapon" });
    expect(effect(bat, "Canseco Bat: Redirect Reach").ac5eChanges[0].value).toBe("reach=30; activity.name === 'Redirect Spell'");
    expect(ob(ItemEnrichers.CenserOfArguingSpirits, "Censer of Arguing Spirits", "wondrous").override.uses).toMatchObject({ max: "3", recovery: [] });
  });

});

describe("Obojima: Tales from the Tall Grass item pass, batch 2 (2026-12-07)", () => {

  const ob = (Enricher: TEnricher, name: string, parsingType = "consumable") => named(Enricher, name, 160, {}, parsingType);

  it("scales the Enhanced and Epic bombs and potions from their base enrichers", () => {
    const bomb = (Enricher: TEnricher, name: string) => {
      const data = ob(Enricher, name).activity.data;
      return [data.save.dc.formula, data.damage.parts[0].number, data.damage.parts[0].denomination, data.target.template.size];
    };
    expect(bomb(ItemEnrichers.BottledBomb, "Bottled Bomb")).toEqual(["14", 1, 8, "5"]);
    expect(bomb(ItemEnrichers.EnhancedBottledBomb, "Enhanced Bottled Bomb")).toEqual(["16", 3, 8, "5"]);
    expect(bomb(ItemEnrichers.EpicBottledBomb, "Epic Bottled Bomb")).toEqual(["19", 20, 6, "30"]);

    const breath = ob(ItemEnrichers.EnhancedLightningBreath, "Enhanced Lightning Breath");
    expect(breath.type).toBe("enchant");
    const exhale = breath.additionalActivities[0].overrides;
    expect(exhale).toMatchObject({ activationType: "bonus", rangeValue: 30, addActivityConsume: true, data: { uses: { max: "1" }, save: { dc: { formula: "16" } } } });
    expect(exhale.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 10 });
    expect(breath.effects[1].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Exhale Lightning")]);
    expect(ob(ItemEnrichers.LightningBreath, "Lightning Breath").additionalActivities[0].overrides.data.save.dc.formula).toBe("12");

    const shock = ob(ItemEnrichers.StaticShock, "Static Shock").additionalActivities[0].overrides;
    expect(shock).toMatchObject({ activationType: "reaction", data: { uses: { max: "1" }, range: { units: "spec" } } });
    expect(ob(ItemEnrichers.EnhancedStaticShock, "Enhanced Static Shock").additionalActivities[0].overrides.data.damage.parts[0].number).toBe(3);
  });

  it("gives the lasting potions riders with the uses the text allows", () => {
    const jipampa = ob(ItemEnrichers.ElixirOfJipampa, "Elixir of Jipampa");
    expect(jipampa.effects[0].changes).toEqual([expect.objectContaining({ key: "system.attributes.init.roll.bonus", value: "5" })]);
    expect(names(jipampa)).toEqual(["Second Reaction"]);
    expect(ob(ItemEnrichers.EssenceOfGreatRivers, "Essence of Great Rivers").additionalActivities[0].overrides.data.uses.max).toBe("3");
    const absorb = ob(ItemEnrichers.FireShield, "Fire Shield").additionalActivities[0];
    expect(absorb.init.type).toBe("heal");
    expect(absorb.overrides.data.healing.custom.formula).toBe("0");
    expect(ob(ItemEnrichers.FireShield, "Fire Shield").effects[0].changes).toEqual([expect.objectContaining({ key: "system.traits.di.value", value: "fire" })]);
    const river = ob(ItemEnrichers.EssenceOfTheRiverSpirit, "Essence of the River Spirit");
    expect(river).toMatchObject({ type: "enchant", activity: { name: "Pour", activationType: "action" } });
    expect(river.additionalActivities[0].init).toMatchObject({ name: "Soak", type: "heal" });
    expect(river.additionalActivities[0].overrides).toMatchObject({
      activationType: "minute", activationValue: 10, targetCount: "1", addActivityConsume: true, data: { uses: { max: "6" } },
    });
    expect(river.effects[1]).toMatchObject({ type: "enchant", activityMatch: "Pour", options: { expiry: null, durationSeconds: null } });
  });

  it("counts the glider's saves, the spheres and the film on the item's uses", () => {
    const glider = ob(ItemEnrichers.Glider, "Glider", "wondrous");
    expect(glider.activity.data.save.dc.formula).toBe("min(20, 10 + 2 * @item.uses.spent)");
    // zero once the six are spent, so the saves continue at the DC cap instead of being refused
    expect(glider.activity.itemConsumeValue).toBe("min(1, @item.uses.value)");
    expect(glider.override.uses).toMatchObject({ max: "6", recovery: [] });
    expect(names(glider)).toEqual(["Operate", "Land"]);
    expect(glider.additionalActivities[1].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-6" });
    const spheres = ob(ItemEnrichers.GuardianSpheres, "Guardian Spheres", "wondrous");
    expect(spheres.override.uses).toMatchObject({ max: "5", recovery: [{ period: "dawn" }] });
    expect(spheres.activity).toMatchObject({ addConsumptionScalingMax: "@item.uses.value", data: { roll: { formula: "5 * @scaling" } } });
    const camera = ob(ItemEnrichers.InstaprintCamera, "Instaprint Camera", "wondrous");
    expect(camera.override.uses.max).toBe("16");
    expect(camera.activity).toMatchObject({ targetType: "creatureOrObject", targetCount: "1", data: { range: { units: "spec" } } });
    const soup = ob(ItemEnrichers.GrandmasTurnipSoup, "Grandma's Turnip Soup").activity;
    expect(soup.addConsumptionScalingMax).toBe("4");
    expect(soup.data.healing.custom.formula).toBe("(@scaling)d@attributes.hd.largestFace + @scaling * @abilities.con.mod");
  });

  it("applies the drunk benefits as timed effects", () => {
    const hooch = effect(ob(ItemEnrichers.GargoyleHooch, "Gargoyle Hooch"), "Gargoyle Hooch").changes.map((change: any) => `${change.key}=${change.value}`);
    expect(hooch).toEqual(["system.attributes.ac.bonus=+2", "system.attributes.movement.speeds.walk=-5"]);
    expect(effect(ob(ItemEnrichers.Invulnerability, "Invulnerability"), "Invulnerability"))
      .toMatchObject({ changes: [{ key: "system.traits.di.value", value: "ALL" }], options: { durationSeconds: null, expiry: "targetStart" } });
    expect(effect(ob(ItemEnrichers.HuntersSpeed, "Hunter's Speed"), "Hunter's Speed").changes[0]).toMatchObject({ value: "90", type: "upgrade" });
    const heroism = ob(ItemEnrichers.Heroism, "Heroism").effects;
    expect(heroism[0]).toMatchObject({ ac5eOnly: true, ac5eChanges: [{ key: "flags.automated-conditions-5e.attack.advantage", value: "usesCount=1; 1" }] });
    expect(heroism[1]).toMatchObject({ ac5eNever: true, options: { durationSeconds: 86400 } });
    // dnd5e enables any effect an activity applies, so none of these may rely on a disabled toggle
    const incoming = ob(ItemEnrichers.Incoming, "Incoming!").effects;
    expect(incoming[0].ac5eChanges[0].value).toBe("bonus=2; actionType.rwak || actionType.rsak");
    expect(incoming[1]).toMatchObject({ ac5eNever: true, changes: [{ key: "system.attributes.ac.bonus" }] });
    expect(incoming[1].options.disabled).toBeUndefined();
    const iron = ob(ItemEnrichers.IronMind, "Iron Mind").effects;
    expect(iron).toHaveLength(1);
    expect(iron[0].changes).toEqual([expect.objectContaining({ key: "system.traits.dr.value", value: "psychic" })]);
    expect(iron[0].ac5eChanges.map((change: any) => change.value)).toEqual([
      "riderStatuses.charmed",
      expect.stringContaining("optin; name=Iron Mind"),
    ]);
    const aid = ob(ItemEnrichers.HerbalistsAid, "Herbalist's Aid").effects;
    expect(aid).toHaveLength(1);
    expect(aid[0]).toMatchObject({ ac5eChanges: [{ key: "flags.automated-conditions-5e.check.bonus", value: expect.stringContaining("optin") }] });
    expect(aid[0].changes ?? []).toEqual([]);
    // an AC5e opt-in per lucky roll, or without AC5e Advantage on every d20 roll until removed
    const luck = ob(ItemEnrichers.IncredibleLuck, "Incredible Luck").effects;
    expect(luck).toHaveLength(2);
    expect(luck[0]).toMatchObject({ ac5eOnly: true, ac5eChanges: [{ key: "flags.automated-conditions-5e.d20.advantage", value: expect.stringContaining("optin") }] });
    expect(luck[1]).toMatchObject({ ac5eNever: true, changes: [{ key: "d20", type: "dnd5e.advantage", value: "1" }] });
    expect(effect(ob(ItemEnrichers.FaceOfFugari, "Face of Fugari"), "Face of Fugari").options.durationSeconds).toBe(60);
    expect(ob(ItemEnrichers.IronBelly, "Iron Belly").activity.data.healing).toMatchObject({ bonus: "5", types: ["temphp"] });
    expect(ob(ItemEnrichers.IslandNectar, "Island Nectar").activity.data.healing).toMatchObject({ bonus: "100", types: ["healing"] });
    const glow = effect(ob(ItemEnrichers.Glowskin, "Glowskin"), "Glowskin");
    expect(glow.changes.map((change: any) => change.value)).toEqual(["30", "60"]);
    expect(glow.options.durationSeconds).toBe(14400);
    // DDB's two darkvision modifiers stack whatever the drinker had: the card offers each case
    const cat = ob(ItemEnrichers.CatsEye, "Cat's Eye");
    expect(cat.clearAutoEffects).toBe(true);
    expect(cat.activity.data.midiProperties).toEqual({ chooseEffects: true });
    expect(cat.effects.map((hint: any) => [hint.name, hint.changes[0].value, hint.changes[0].type, hint.options.durationSeconds])).toEqual([
      ["Cat's Eye", "60", "upgrade", 3600],
      ["Cat's Eye (Existing Darkvision)", "30", "add", 3600],
    ]);
  });

  it("adds the weapons' and gear's own actions", () => {
    const fan = ob(ItemEnrichers.Fan, "Fan", "weapon").additionalActivities[0];
    expect(fan.build.activationOverride).toMatchObject({ type: "reaction" });
    expect(fan.overrides.data.roll.formula).toBe("@abilities.dex.mod");
    const pan = ob(ItemEnrichers.FryingPan, "Frying Pan", "weapon");
    expect(pan.additionalActivities[0].build.activationOverride).toMatchObject({ type: "bonus" });
    expect(effect(pan, "Frying Pan Guard").options).toMatchObject({ durationSeconds: null, expiry: "targetEnd" });
    const spear = ob(ItemEnrichers.FishermansSpear, "Fishermans Spear", "weapon");
    expect(spear.additionalActivities.map((activity: any) => [activity.overrides.data.attack.bonus, activity.overrides.data.range.value]))
      .toEqual([["-1", "10"], ["-2", "15"]]);
    expect(spear.effects[0]).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
    expect(spear.effects[0].ac5eChanges.map((change: any) => change.value))
      .toEqual(["reach=10; activity.name === 'Extend (10 ft)'", "reach=15; activity.name === 'Extend (15 ft)'"]);
    const collar = ob(ItemEnrichers.FamiliarsCollar, "Familiar's Collar", "wondrous").additionalActivities[0];
    expect(collar.overrides).toMatchObject({ addSpellUuid: "Control Animal", noConsumeTargets: true, data: { activation: { override: true } } });
    const gloves = ob(ItemEnrichers.HurlersGloves, "Hurler's Gloves", "wondrous");
    expect(gloves.effects[0].changes[0].conditions).toContain("thrown");
    expect(gloves.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.range", value: expect.stringMatching(/^short=\+15; long=\+15; .*thrown/) });
    const hook = ob(ItemEnrichers.HookSling, "Hook Sling", "wondrous");
    expect(hook.activity).toMatchObject({ activationType: "bonus", addItemConsume: true, itemConsumeValue: "1", data: { range: { value: "20" } } });
    expect(hook.override.uses).toMatchObject({ max: "1", autoDestroy: false });
    expect(names(hook)).toEqual(["Wind Back"]);
    expect(hook.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-1" });
    expect(ob(ItemEnrichers.HealingGas, "Healing Gas").activity.data.target.template).toMatchObject({ type: "sphere", size: "5" });
  });

  it("gives the long-lived potions an effect or a tracker", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.ElderElixir, "Elder Elixir"],
      [ItemEnrichers.IntoxicatingAroma, "Intoxicating Aroma"],
      [ItemEnrichers.EyesOfAkibu, "Eyes of Akibu"],
      [ItemEnrichers.GobbleGunk, "Gobble Gunk"],
      [ItemEnrichers.HiddenHand, "Hidden Hand"],
      [ItemEnrichers.HomewardTonic, "Homeward Tonic"],
      [ItemEnrichers.Hsirebbig, "Hsirebbig"],
    ] as [TEnricher, string][]) {
      const potion = ob(Enricher, name);
      expect(potion.override.trackingEffect).toBe(true);
      // the tracker goes on whoever the activity targets, so the drink is self
      expect(potion.activity).toMatchObject({ targetType: "self", rangeSelf: true });
    }
    expect(effect(ob(ItemEnrichers.EaglesVision, "Eagle's Vision"), "Eagle's Vision"))
      .toMatchObject({ ac5eChanges: [{ key: "flags.automated-conditions-5e.range", value: "noLongDisadvantage; actionType.rwak" }], options: { durationSeconds: 60 } });
    expect(effect(ob(ItemEnrichers.ElixirOfOmnimind, "Elixir of Omnimind"), "Elixir of Omnimind").changes[0])
      .toMatchObject({ key: "system.attributes.concentration.limit", value: "2" });
    expect(ob(ItemEnrichers.ElderElixir, "Elder Elixir").activity.data.roll).toMatchObject({ formula: "1d12", name: "Months" });
    const echoes = ob(ItemEnrichers.ElixirOfEchoes, "Elixir of Echoes");
    expect(echoes.type).toBe("enchant");
    expect(echoes.additionalActivities[0].overrides).toMatchObject({ activationType: "special", addActivityConsume: true, data: { uses: { max: "1" } } });
    // a disabled effect stops expiring, so the toggled flight is kept apart from the 24-hour tracker,
    // first because the apply tray preselects only the first effect
    const friendship = ob(ItemEnrichers.GrandFriendship, "Grand Friendship");
    expect(friendship.activity).toMatchObject({ targetType: "creature", targetCount: "8" });
    expect(friendship.effects.map((hint: any) => [hint.name, (hint.changes ?? []).map((change: any) => change.value), hint.options.durationSeconds]))
      .toEqual([["Grand Friendship: Flight", ["60"], 86400], ["Grand Friendship", [], 86400]]);
    for (const [Enricher, name, type] of [
      [ItemEnrichers.Hindsight, "Hindsight", "object"],
      [ItemEnrichers.EssenceOfUmami, "Essence of Umami", "object"],
      [ItemEnrichers.GardnersSolution, "Gardner's Solution", "object"],
      [ItemEnrichers.Homegrown, "Homegrown", "space"],
    ] as [TEnricher, string, string][]) {
      expect(ob(Enricher, name).activity.data).toMatchObject({ target: { affects: { type, count: "1" } }, duration: { units: "inst" } });
    }
    expect(ob(ItemEnrichers.InvisibleTonic, "Invisible Tonic").activity).toMatchObject({ targetType: "object", targetCount: "1", data: { duration: { units: "perm" } } });
    expect(ob(ItemEnrichers.IllusionInABottle, "Illusion in a Bottle").activity.data.target.template).toMatchObject({ type: "cube", size: "20" });
    const gametoy = ob(ItemEnrichers.Gametoy, "Gametoy");
    expect(gametoy.activity.data.visibility).toEqual({ requireMagic: false });
    const gametoyData = { system: {} as Record<string, any> };
    gametoy.override.func({ enricher: { data: gametoyData } });
    expect(gametoyData.system.attunement).toBe("required");
  });

  it("follows dnd5e's falling damage support on Fluffplum Tonic and Hover Hopper", () => {
    setDnd5e61Features(true);
    try {
      expect(effect(ob(ItemEnrichers.FluffplumTonic, "Fluffplum Tonic"), "Fluffplum Tonic").changes[0]).toMatchObject({ key: "system.traits.di.value", value: "falling" });
      expect(effect(ob(ItemEnrichers.HoverHopper, "Hover Hopper", "wondrous"), "Hover Hopper: Inflated").changes[0]).toMatchObject({ key: "system.traits.dr.value", value: "falling" });
    } finally {
      setDnd5e61Features(false);
    }
    expect(effect(ob(ItemEnrichers.FluffplumTonic, "Fluffplum Tonic"), "Fluffplum Tonic").changes).toEqual([]);
    expect(effect(ob(ItemEnrichers.HoverHopper, "Hover Hopper", "wondrous"), "Hover Hopper: Inflated").changes).toEqual([]);
  });

});

describe("Obojima: Tales from the Tall Grass item pass, batch 3 (2026-12-08)", () => {

  const ob = (Enricher: TEnricher, name: string, parsingType = "consumable") => named(Enricher, name, 160, {}, parsingType);

  /** The activities an override func leaves, as [type, name, condition]. */
  const afterFunc = (enricher: any, activities: Record<string, any>) => {
    const data = { system: { activities } };
    enricher.override.func({ enricher: { data } });
    return Object.values(data.system.activities).map((activity: any) => [activity.type, activity.name, activity.activation?.condition ?? ""]);
  };
  const restricted = () => ({
    attack: { type: "attack", name: "", activation: { type: "action" } },
    night: { type: "attack", name: "Restriction: At night.", activation: { type: "action" } },
  });

  it("names the Lunar weapons' night attack and keeps the weapon's damage on it", () => {
    const axe = ob(ItemEnrichers.LunarWeapon, "Lunar Battleaxe", "weapon");
    expect(axe.activity).toEqual({ additionalDamageIncludeBase: true });
    expect(afterFunc(axe, restricted())).toEqual([["attack", "", ""], ["attack", "At Night", "At night"]]);
    // the family root is an ammunition record standing in for any weapon
    const root = ob(ItemEnrichers.LunarWeapon, "Lunar Weapon");
    expect(root.activity).toBeNull();
    expect(root.override).toBeNull();
    // other books' "Lunar" weapons the name hints reach keep their parse
    expect(named(ItemEnrichers.LunarWeapon, "Lunar Dagger", 151, {}, "weapon").activity).toBeNull();
    // only the night restriction is renamed
    const other = { other: { type: "attack", name: "Restriction: Against fiends.", activation: { type: "action" } } };
    expect(afterFunc(axe, other)).toEqual([["attack", "Restriction: Against fiends.", ""]]);
  });

  it("keeps the Lunar Fan's Deflect and the Lunar Frying Pan's Guard beside the night attack", () => {
    const fan = ob(ItemEnrichers.LunarFan, "Lunar Fan", "weapon");
    expect(fan.activity).toEqual({ additionalDamageIncludeBase: true });
    expect(fan.additionalActivities[0].init.name).toBe("Deflect");
    expect(afterFunc(fan, restricted())[1]).toEqual(["attack", "At Night", "At night"]);
    const pan = ob(ItemEnrichers.LunarFryingPan, "Lunar Frying Pan", "weapon");
    expect(pan.activity).toEqual({ additionalDamageIncludeBase: true });
    expect(effect(pan, "Frying Pan Guard").changes[0]).toMatchObject({ key: "system.attributes.ac.bonus" });
    expect(afterFunc(pan, restricted())[1]).toEqual(["attack", "At Night", "At night"]);
    const crook = ob(ItemEnrichers.LunarShepherdCrook, "Lunar Shepherd Crook", "weapon");
    expect(crook.activity).toEqual({ additionalDamageIncludeBase: true });
    expect(crook.additionalActivities[0].init.name).toBe("Hook");
    expect(afterFunc(crook, restricted())[1]).toEqual(["attack", "At Night", "At night"]);
  });

  it("gives Obojima's Lunar Glaive the night attack and leaves Ebon Tides' its reach", () => {
    const obojima = ob(ItemEnrichers.LunarLances, "Lunar Glaive", "weapon");
    expect(obojima.activity).toEqual({ additionalDamageIncludeBase: true });
    expect(afterFunc(obojima, restricted())[1]).toEqual(["attack", "At Night", "At night"]);
    const ebon = named(ItemEnrichers.LunarLances, "Lunar Glaive", 151, {}, "weapon");
    expect(ebon.activity).toBeNull();
    const data = { system: { properties: ["rch"], range: { value: 10, reach: null } } };
    ebon.override.func({ enricher: { data } });
    expect(data.system.range).toEqual({ value: null, reach: 20 });
  });

  it("builds the potions' riders, effects and rolls", async () => {
    const voice = ob(ItemEnrichers.KeeningVoice, "Keening Voice");
    expect(voice.type).toBe("enchant");
    expect(voice.additionalActivities[0].overrides).toMatchObject({
      activationType: "bonus",
      rangeValue: 60,
      data: { attack: { ability: "none", bonus: "@skills.prf.total", flat: true }, damage: { parts: [{ number: 1, denomination: 6, types: ["thunder"] }] } },
    });
    expect(voice.effects[1].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Keening Wail")]);
    // a creature that can't hear you is unaffected
    expect(voice.effects[0].ac5eChanges).toEqual(["attack", "use"].map((hook) => expect.objectContaining({
      key: `flags.automated-conditions-5e.${hook}.fail`,
      value: expect.stringContaining("opponentActor.statuses.deafened && activity.name === 'Keening Wail'"),
    })));

    // the rolled dice total doubles, not the dice count; a part's flat bonus is added back after it
    const pop = effect(ob(ItemEnrichers.KineticPop, "Kinetic Pop"), "Kinetic Pop").changes;
    expect(pop.map((change: any) => [change.key, change.value, change.type])).toEqual([
      ...["base", "versatile"].flatMap((part) => [
        [`system.damage.${part}.custom.enabled`, "true", "override"],
        [`system.damage.${part}.custom.formula`, `2 * ((@{item.damage.${part}.number})d(@{item.damage.${part}.denomination}))`, "override"],
        [`system.damage.${part}.custom.formula`, `2 * ((@{item.damage.${part}.number})d(@{item.damage.${part}.denomination})) + @{item.damage.${part}.bonus}`, "override"],
      ]),
      ["system.damage.versatile.custom.enabled", "true", "override"],
      ["system.damage.versatile.custom.formula", "2 * ((@{item.damage.base.number})d(@{item.damage.base.denomination} + 2))", "override"],
    ]);
    expect(JSON.parse(pop[7].conditions).v[1]).toEqual({ o: "NOT", v: { k: "item.damage.versatile.number", o: "gte", v: 1 } });
    expect(JSON.parse(pop[0].conditions)).toEqual({ k: "item.damage.base.number", o: "gte", v: 1 });
    expect(JSON.parse(pop[1].conditions).v[1]).toEqual({ k: "item.damage.base.bonus", o: "empty", v: true });
    expect(JSON.parse(pop[2].conditions).v[1]).toEqual({ k: "item.damage.base.bonus", o: "empty", v: false });
    expect(ob(ItemEnrichers.KineticPop, "Kinetic Pop").activity.data.restrictions).toEqual({ type: "weapon", allowMagical: false });
    expect(effect(ob(ItemEnrichers.KineticPop, "Kinetic Pop"), "Kinetic Pop").daeSpecialDurations).toEqual(["1Hit"]);

    expect(effect(ob(ItemEnrichers.LanguageLore, "Language Lore"), "Language Lore").changes[0])
      .toMatchObject({ key: "system.traits.languages.value", value: "ALL" });
    const nostalgia = effect(ob(ItemEnrichers.ManifestedNostalgia, "Manifested Nostalgia"), "Manifested Nostalgia");
    expect(nostalgia.changes.map((change: any) => [change.key, change.value, change.type]))
      .toEqual([["system.abilities.str.value", "10", "downgrade"], ["system.abilities.dex.value", "10", "downgrade"]]);

    const cocoon = ob(ItemEnrichers.LastResort, "Last Resort");
    expect(cocoon.activity.data.roll.formula).toBe("1d6 * 10 + 1d4");
    expect(effect(cocoon, "Last Resort: Cocoon")).toMatchObject({
      changes: [{ key: "system.traits.di.value", value: "ALL" }, { key: "system.attributes.movement.multiplier", value: "0" }],
      statuses: ["Incapacitated"],
      options: { durationSeconds: null, expiry: null },
    });
    expect(effect(ob(ItemEnrichers.MindTransfer, "Mind Transfer"), "Mind Transfer: Transferred")).toMatchObject({
      activityMatch: "First Touch",
      statuses: ["Unconscious"],
      options: { durationSeconds: 3600 },
    });
    expect(ob(ItemEnrichers.LifetimeSupply, "Lifetime Supply").activity.data.roll.formula).toBe("(1d4 + 2) * 100");

    // Uncork's macro rolls the damage and swaps the bottle for the healing potion; it spends nothing
    // itself, as dnd5e would delete the last bottle before the macro ran
    const lifeSteal = ob(ItemEnrichers.LifeSteal, "Life-Steal");
    expect(lifeSteal.type).toBe("ddbmacro");
    expect(lifeSteal.activity).toMatchObject({ name: "Uncork", activationType: "action", rangeValue: 10, noConsumeTargets: true });
    expect(lifeSteal.activity.addItemConsume).toBeUndefined();
    expect(lifeSteal.activity.data.macro).toMatchObject({ function: "ddb.item.lifeSteal" });
    expect(JSON.parse(lifeSteal.activity.data.macro.parameters))
      .toEqual({ damage: "3d6", damageType: "necrotic", potionName: "Life-Steal Healing Potion", potionUuid: "" });
    // the potion's Drink, moved onto the compendium copy in cleanup
    expect(lifeSteal.additionalActivities[0].init).toMatchObject({ name: "Drink", type: "heal" });
    expect(lifeSteal.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, data: { healing: { custom: { formula: "0" } } } });
    // without an items compendium the Drink still leaves Life-Steal, and the macro builds the potion
    const drinkId = itemActivityId("Drink");
    lifeSteal.data.system.activities = { uncork: { type: "ddbmacro" }, [drinkId]: { type: "heal", name: "Drink" } };
    await lifeSteal.cleanup();
    expect(Object.keys(lifeSteal.data.system.activities)).toEqual(["uncork"]);

    const arcana = ob(ItemEnrichers.LiquidArcana, "Liquid Arcana").activity;
    expect(arcana.additionalConsumptionTargets).toEqual([{ type: "spellSlots", target: "1", value: "-1", scaling: { mode: "level", formula: "" } }]);
    expect(arcana.data.consumption.scaling).toEqual({ allowed: true, max: "4" });
    expect(ob(ItemEnrichers.LiquidArcana, "Liquid Arcana").additionalActivities[0].overrides.additionalConsumptionTargets)
      .toEqual([{ type: "attribute", target: "spells.pact.value", value: "-min(1,max(0,@spells.pact.max - @spells.pact.value)) * min(1,max(0,5 - @spells.pact.level))" }]);

    expect(findSRDItemSummon("Liquid Cat")).toMatchObject({ activityName: "Pour", activationType: "bonus", profiles: [{ creature: "Cat" }] });
    expect(ob(ItemEnrichers.Mosspot, "Mosspot").activity.data.profiles[0].name).toBe("Mosslings#5322030");
  });

  it("offers Merriment and Mind Over Might's choices as one effect each", () => {
    const merriment = ob(ItemEnrichers.Merriment, "Merriment").effects;
    expect(merriment).toHaveLength(18);
    expect(effect(ob(ItemEnrichers.Merriment, "Merriment"), "Merriment (Stealth)").changes).toEqual([
      expect.objectContaining({ key: "system.skills.ste.value", value: "2", type: "upgrade" }),
      expect.objectContaining({ key: "check", value: "-1", type: "dnd5e.advantage", conditions: JSON.stringify({ o: "NOT", v: { k: "roll.skill", o: "exact", v: "ste" } }) }),
    ]);
    const might = ob(ItemEnrichers.MindOverMight, "Mind Over Might").effects;
    expect(might.map((hint: any) => hint.name)).toEqual(["Mind Over Might (Intelligence)", "Mind Over Might (Wisdom)"]);
    expect(might[1].changes.slice(0, 2).map((change: any) => [change.key, change.value, change.type]))
      .toEqual([["system.skills.ath.ability", "wis", "override"], ["system.skills.acr.ability", "wis", "override"]]);
  });

  it("targets what the potions are poured on and tracks the long-lived ones on the drinker", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.LiquidDisguise, "Liquid Disguise"],
      [ItemEnrichers.MelodiousBirdCalls, "Melodious Bird Calls"],
      [ItemEnrichers.MindTransfer, "Mind Transfer"],
      [ItemEnrichers.NewLife, "New Life"],
      [ItemEnrichers.ObjectEmbodiment, "Object Embodiment"],
    ] as [TEnricher, string][]) {
      const potion = ob(Enricher, name);
      expect(potion.override.trackingEffect).toBe(true);
      expect(potion.activity).toMatchObject({ name: "Drink", targetType: "self", rangeSelf: true });
    }
    for (const [Enricher, name, type] of [
      [ItemEnrichers.LiquidDispel, "Liquid Dispel", "creatureOrObject"],
      [ItemEnrichers.LiquidLockpick, "Liquid Lockpick", "object"],
      [ItemEnrichers.LiquidMending, "Liquid Mending", "object"],
      [ItemEnrichers.MachineOil, "Machine Oil", "object"],
      [ItemEnrichers.MoveAThing, "Move A Thing", "object"],
      [ItemEnrichers.OilOfTheTrademarkFlourish, "Oil of the Trademark Flourish", "object"],
    ] as [TEnricher, string, string][]) {
      expect(ob(Enricher, name).activity.data.target.affects).toMatchObject({ type, count: "1" });
    }
    expect(ob(ItemEnrichers.LiquidLockpick, "Liquid Lockpick").activity.data.roll).toMatchObject({ formula: "1d4", name: "DC Reduction" });
    const elixir = ob(ItemEnrichers.LunarElixir, "Lunar Elixir");
    expect(elixir.activity.data.target.template).toMatchObject({ type: "cylinder", size: "20", height: "300" });
    expect(elixir.activity.data.behaviors).toHaveLength(1);
    expect(elixir.effects[0]).toMatchObject({ name: "Lunar Elixir: Moon Gravity", standalone: true });
    const trance = ob(ItemEnrichers.MeditativeTrance, "Meditative Trance");
    expect(trance.override?.trackingEffect).toBeUndefined();
    expect(trance.activity.data.duration).toMatchObject({ units: "spec" });
    expect(effect(trance, "Meditative Trance").options).toMatchObject({ durationSeconds: null, expiry: "shortRest" });
    const magic = ob(ItemEnrichers.NewlyFoundMagic, "Newly Found Magic");
    expect(magic.activity).toMatchObject({ name: "Drink", targetType: "self" });
    expect(effect(magic, "Newly Found Magic").options).toMatchObject({ durationSeconds: null });
    expect(ob(ItemEnrichers.KeysToTheSandcastle, "Keys to the Sandcastle", "wondrous").stopDefaultActivity).toBe(true);
  });

  it("builds the wondrous items' checks, uses and areas", () => {
    expect(ob(ItemEnrichers.Keytar, "Keytar", "wondrous").activity).toMatchObject({
      type: "check",
      activationType: "minute",
      data: { range: { units: "self" }, check: { ability: "cha", associated: ["prf"] } },
    });
    const teapot = ob(ItemEnrichers.LafulasIronTeapot, "Lafula's Iron Teapot", "wondrous");
    expect(teapot.override.uses).toMatchObject({ max: "1", recovery: [] });
    expect(teapot.activity.data.target.affects.count).toBe("6");
    const curses = teapot.effects.map((hint: any) => hint.name);
    expect(curses).toContain("Lafula's Curse: Attacks");
    expect(curses.every((name: string) => name.startsWith("Lafula's Curse: "))).toBe(true);
    expect(effect(teapot, "Lafula's Curse: Attacks").options.durationSeconds).toBe(31536000);
    expect(effect(teapot, "Lafula's Curse: Attacks").options.description).toContain("the tea's maker");
    expect(effect(teapot, "Lafula's Curse: Resilience").activityMatch).toBe("Brew Tea");
    expect(teapot.additionalActivities[0]).toMatchObject({
      init: { name: "Curse Damage", type: "damage" },
      overrides: { data: { damage: { parts: [{ number: 1, denomination: 8, types: ["necrotic"] }] } } },
    });
    const pinwheel = ob(ItemEnrichers.OikisPinwheel, "Oiki's Pinwheel", "wondrous");
    expect(pinwheel.override.uses).toMatchObject({ max: "1" });
    expect(pinwheel.activity.data.target).toMatchObject({ affects: { type: "enemy" }, template: { type: "sphere", size: "120" } });
    expect(effect(pinwheel, "Oiki's Pinwheel: Stunned").options).toMatchObject({ durationSeconds: 60 });
    expect(ob(ItemEnrichers.OnlyMembersJacket, "Only Members Jacket", "wondrous").activity).toMatchObject({ activationType: "action", targetType: "self" });
  });

});

describe("Obojima: Tales from the Tall Grass item pass, batch 4 (2026-12-08)", () => {

  const ob = (Enricher: TEnricher, name: string, parsingType = "consumable") => named(Enricher, name, 160, {}, parsingType);
  const changes = (hint: any) => hint.changes.map((change: any) => [change.key, change.value, change.type]);

  it("tracks the long-lived flavour potions on the drinker", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.Pathseeking, "Pathseeking"],
      [ItemEnrichers.PerfectMemory, "Perfect Memory"],
      [ItemEnrichers.Pigment, "Pigment"],
      [ItemEnrichers.PocketStomach, "Pocket Stomach"],
      [ItemEnrichers.PotionOfReprieve, "Potion of Reprieve"],
      [ItemEnrichers.ProjectedThoughts, "Projected Thoughts"],
      [ItemEnrichers.SimulacrumElixir, "Simulacrum Elixir"],
      [ItemEnrichers.SpiritAppendage, "Spirit Appendage"],
    ] as [TEnricher, string][]) {
      const potion = ob(Enricher, name);
      expect(potion.override.trackingEffect).toBe(true);
      expect(potion.activity).toMatchObject({ name: "Drink", targetType: "self", rangeSelf: true });
    }
    expect(ob(ItemEnrichers.SpiritAppendage, "Spirit Appendage").activity.data.roll).toMatchObject({ formula: "1d12", name: "Days" });
  });

  it("applies the drunk benefits as timed effects on the drinker", () => {
    expect(changes(effect(ob(ItemEnrichers.PotionOfSoftSteps, "Potion of Soft Steps"), "Potion of Soft Steps")))
      .toEqual([["system.skills.ste.roll.bonus", "2", "add"]]);
    expect(changes(effect(ob(ItemEnrichers.SharpMind, "Sharp Mind"), "Sharp Mind")))
      .toEqual([["system.abilities.int.save.roll.bonus", "2", "add"], ["system.traits.dr.value", "psychic", "add"]]);
    expect(changes(effect(ob(ItemEnrichers.SheepDragonBrew, "Sheep Dragon Brew"), "Sheep Dragon Brew")))
      .toEqual([["system.attributes.ac.bonus", "+1", "add"], ["system.traits.dr.value", "cold", "add"]]);
    expect(changes(effect(ob(ItemEnrichers.SkySwimming, "Sky Swimming"), "Sky Swimming")))
      .toEqual([["system.attributes.movement.speeds.fly", "15", "upgrade"], ["system.attributes.movement.hover", "true", "override"]]);
    expect(changes(effect(ob(ItemEnrichers.Slugskin, "Slugskin"), "Slugskin"))).toEqual([["system.traits.dr.value", "piercing", "add"]]);
    expect(changes(effect(ob(ItemEnrichers.SoftPaw, "Soft Paw"), "Soft Paw"))[0][0]).toBe("system.abilities.dex.check.roll.mode");
    for (const [Enricher, name, seconds] of [
      [ItemEnrichers.PotionOfSoftSteps, "Potion of Soft Steps", 600],
      [ItemEnrichers.SharpMind, "Sharp Mind", 28800],
      [ItemEnrichers.SheepDragonBrew, "Sheep Dragon Brew", 3600],
      [ItemEnrichers.SkySwimming, "Sky Swimming", 600],
      [ItemEnrichers.Slugskin, "Slugskin", 60],
      [ItemEnrichers.SoftPaw, "Soft Paw", 600],
    ] as [TEnricher, string, number][]) {
      const potion = ob(Enricher, name);
      expect(potion.clearAutoEffects).toBe(true);
      expect(potion.activity).toMatchObject({ name: "Drink", targetType: "self" });
      expect(effect(potion, name).options).toMatchObject({ transfer: false, durationSeconds: seconds });
    }
    const paranoia = ob(ItemEnrichers.Paranoia, "Paranoia");
    expect(paranoia.override?.trackingEffect).toBeUndefined();
    expect(changes(effect(paranoia, "Paranoia"))).toEqual([["system.traits.ci.value", "surprised", "add"]]);
    expect(effect(paranoia, "Paranoia").options.durationSeconds).toBe(28800);
    const salyri = ob(ItemEnrichers.SpiritOfSalyri, "Spirit of Salyri").effects;
    expect(salyri.map((hint: any) => changes(hint)[0][1])).toEqual(["lgt", "med", "hvy", "shl"]);
    expect(salyri[0]).toMatchObject({ name: "Spirit of Salyri: Light Armor", options: { durationSeconds: 86400 } });
  });

  it("gives the conditional Advantages as AC5e opt-ins on the skill", () => {
    for (const [Enricher, name, skill] of [
      [ItemEnrichers.ParadisePlumage, "Paradise Plumage", "prf"],
      [ItemEnrichers.PigSnout, "Pig Snout", "prc"],
      [ItemEnrichers.SuperSinging, "Super Singing", "prf"],
    ] as [TEnricher, string, string][]) {
      const hint = effect(ob(Enricher, name), name);
      expect(hint.changes).toBeUndefined();
      expect(hint.ac5eChanges[0]).toMatchObject({
        key: "flags.automated-conditions-5e.skill.advantage",
        value: expect.stringContaining(`optin; skill.${skill}; name=${name}`),
      });
    }
  });

  it("drinks the lasting potions as self-enchantments revealing their follow-ups", () => {
    for (const [Enricher, name, rider, seconds] of [
      [ItemEnrichers.PhotosyntheticSkin, "Photosynthetic Skin", "Sunlit Hour", "24"],
      [ItemEnrichers.Prickleskin, "Prickleskin", "Spines", "1"],
      [ItemEnrichers.RapidWithdrawal, "Rapid Withdrawal", "Withdraw", "1"],
      [ItemEnrichers.PumpkinPatchGuard, "Pumpkin Patch Guard", "Lantern Gaze", "1"],
      [ItemEnrichers.SeveredReaction, "Severed Reaction", "Second Reaction", ""],
      [ItemEnrichers.StinkBrew, "Stink Brew", "Smell Duration", "4"],
      [ItemEnrichers.PotionOfHealingTouch, "Potion of Healing Touch", "Healing Touch", "1"],
    ] as [TEnricher, string, string, string][]) {
      const potion = ob(Enricher, name);
      expect(potion.type).toBe("enchant");
      expect(potion.activity.data.duration.value).toBe(seconds);
      expect(potion.effects[1].data.flags.ddbimporter.activityRiders[0]).toBe(itemActivityId(rider));
    }
    expect(ob(ItemEnrichers.SeveredReaction, "Severed Reaction").activity.data.duration.units).toBe("perm");
    // a roll subtracted from current hit points, not damage that temporary hit points would absorb
    const second = ob(ItemEnrichers.SeveredReaction, "Severed Reaction").additionalActivities[0];
    expect(second.init.type).toBe("utility");
    expect(second.overrides.data.roll).toMatchObject({ formula: "floor(@details.level / 2)", visible: true });
    const prickle = ob(ItemEnrichers.Prickleskin, "Prickleskin");
    expect(prickle.effects[1].data.flags.ddbimporter.activityRiders)
      .toEqual([itemActivityId("Spines"), itemActivityId("Spines (Grapple)")]);
    expect(new Set(prickle.effects[1].data.flags.ddbimporter.activityRiders).size).toBe(2);
    expect(prickle.additionalActivities.map((rider: any) => rider.overrides.activationType)).toEqual(["bonus", "special"]);
    expect(ob(ItemEnrichers.RapidWithdrawal, "Rapid Withdrawal").additionalActivities[0].overrides)
      .toMatchObject({ activationType: "reaction", midiUseCondition: "reaction == 'isDamaged'" });

    const pumpkin = ob(ItemEnrichers.PumpkinPatchGuard, "Pumpkin Patch Guard");
    expect(pumpkin.additionalActivities[0].overrides.data.target.template).toMatchObject({ type: "cone", size: "15" });
    const fire = effect(pumpkin, "Pumpkin Patch Guard: Faerie Fire");
    expect(fire.activityMatch).toBe("Lantern Gaze");
    expect(changes(fire)[0]).toEqual(["system.traits.ci.value", "invisible", "add"]);
    expect(fire.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.attack.advantage");
    expect(fire.midiChanges[0].key).toBe("flags.midi-qol.grants.advantage.attack.all");

    const glow = ob(ItemEnrichers.RatatamsGlowskinElixir, "Ratatam's Glowskin Elixir");
    expect(glow.effects[1].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Intensify"), itemActivityId("Flare")]);
    expect(changes(glow.effects[0])).toEqual([["token.light.dim", "10", "upgrade"]]);
    const flare = glow.additionalActivities[1].overrides;
    expect(flare.data).toMatchObject({
      uses: { max: "1" },
      save: { ability: ["con"], dc: { formula: "16" } },
      target: { template: { type: "radius", size: "30" } },
    });
    expect(effect(glow, "Ratatam's Glowskin Elixir: Blinded")).toMatchObject({ statuses: ["Blinded"], options: { durationSeconds: 60 } });
    expect(changes(effect(glow, "Ratatam's Glowskin Elixir: Intensified")))
      .toEqual([["token.light.bright", "10", "upgrade"], ["token.light.dim", "20", "upgrade"]]);
    // applied to the actor, so it cannot outlast the potion's 8 hours
    expect(effect(glow, "Ratatam's Glowskin Elixir: Intensified").options.durationSeconds).toBe(28800);
  });

  it("throws and pours the potions at what they affect", () => {
    const distress = ob(ItemEnrichers.RespiratoryDistress, "Respiratory Distress");
    expect(distress.activity.data).toMatchObject({ range: { value: "60" }, target: { template: { type: "sphere", size: "15" } } });
    expect(effect(distress, "Respiratory Distress: Coughing")).toMatchObject({ options: { expiry: "targetStart" } });
    const smoke = ob(ItemEnrichers.SeekingSmoke, "Seeking Smoke");
    expect(smoke.activity).toMatchObject({ targetType: "creature", data: { range: { value: "30" } } });
    expect(changes(effect(smoke, "Coated in Smoke"))).toEqual([["system.skills.ste.roll.mode", "-1", "add"]]);
    const repellent = ob(ItemEnrichers.SpiritRepellent, "Spirit Repellent");
    expect(repellent.activity.data.target.template).toMatchObject({ type: "radius", size: "30" });
    expect(repellent.additionalActivities[0]).toMatchObject({
      init: { name: "Pour", type: "save" },
      build: { saveOverride: { ability: ["cha"], dc: { formula: "15" } }, targetOverride: { template: { type: "sphere", size: "30" } } },
      overrides: { addItemConsume: true, itemConsumeValue: "1" },
    });
    expect(effect(repellent, "Repelled by Spirit Repellent").activitiesMatch).toEqual(["Drink", "Pour"]);
    const stink = ob(ItemEnrichers.StinkBrew, "Stink Brew");
    expect(stink.type).toBe("enchant");
    expect(stink.effects[1].data.flags.ddbimporter.activityRiders).toEqual([itemActivityId("Smell Duration"), itemActivityId("Stink")]);
    expect(stink.additionalActivities[0].overrides.data.roll).toMatchObject({ formula: "1d4", name: "Rounds" });
    expect(stink.additionalActivities[1].overrides.data).toMatchObject({
      save: { ability: ["con"], dc: { formula: "13" } },
      target: { template: { type: "radius", size: "15" } },
    });
    expect(effect(stink, "Repelled by the Stink").activityMatch).toBe("Stink");
    const touch = ob(ItemEnrichers.PotionOfHealingTouch, "Potion of Healing Touch").additionalActivities[0];
    expect(touch).toMatchObject({
      init: { name: "Healing Touch", type: "heal" },
      build: { generateHealing: true, healingPart: { number: 2, denomination: 4 } },
      overrides: { activationType: "bonus", data: { uses: { max: "1" }, range: { units: "touch" } } },
    });
    for (const [Enricher, name, type] of [
      [ItemEnrichers.PocketPortal, "Pocket Portal", "space"],
      [ItemEnrichers.PotionOfAttunement, "Potion of Attunement", "object"],
      [ItemEnrichers.PotionOfFreezing, "Potion of Freezing", "object"],
      [ItemEnrichers.SecretPath, "Secret Path", "object"],
    ] as [TEnricher, string, string][]) {
      expect(ob(Enricher, name).activity.data.target.affects).toMatchObject({ type, count: "1" });
    }
    setDnd5e61Features(false);
    expect(ob(ItemEnrichers.SpiritualRebuke, "Spiritual Rebuke").activity.data).toMatchObject({
      target: { template: { type: "cube", size: "10" } },
      duration: { value: "1", units: "year" },
    });
    // dnd5e 6.1 places the cube with the system's antimagic behavior
    setDnd5e61Features(true);
    try {
      const rebuke = ob(ItemEnrichers.SpiritualRebuke, "Spiritual Rebuke");
      expect(rebuke.type).toBe("utility");
      expect(rebuke.activity).toMatchObject({
        name: "Pour",
        addItemConsume: true,
        data: { target: { template: { type: "cube", size: "10" } }, duration: { value: "1", units: "year" } },
      });
      expect(rebuke.activity.data.behaviors.map((behavior: any) => behavior.type)).toEqual(["antimagic"]);
    } finally {
      setDnd5e61Features(false);
    }
    const sweets = ob(ItemEnrichers.SpiritSweets, "Spirit Sweets");
    expect(sweets.activity.data.roll).toMatchObject({ formula: "1d4", name: "Days" });
    expect(sweets.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("casts the potions' and the bike's spells, without the parse's bare utilities", () => {
    for (const [Enricher, name, spell, activation] of [
      [ItemEnrichers.RubyRedBike, "Ruby Red Bike", "Wall of Fire", "action"],
      [ItemEnrichers.ShadowChild, "Shadow Child", "Unseen Servant", "bonus"],
    ] as [TEnricher, string, string, string][]) {
      const item = ob(Enricher, name, "wondrous");
      expect(item.stopDefaultActivity).toBe(true);
      expect(item.additionalActivities[0]).toMatchObject({
        init: { name: spell, type: "cast" },
        overrides: { addSpellUuid: spell, addItemConsume: true, itemConsumeValue: "1", data: { activation: { type: activation } } },
      });
      expect(item.additionalActivities).toHaveLength(1);
    }
    // DDB's item spell makes the bike per-spell, which clears the parsed dawn pool
    expect(ob(ItemEnrichers.RubyRedBike, "Ruby Red Bike", "wondrous").override.uses)
      .toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    const fog = ob(ItemEnrichers.PotionOfFog, "Potion of Fog");
    expect(fog.stopDefaultActivity).toBe(true);
    fog.data.system.activities = { cast: { type: "cast", name: "Fog Cloud (Potion of Fog)", spell: { properties: ["vocal", "somatic", "material"] } } };
    return fog.cleanup().then(() => {
      expect(fog.data.system.activities.cast.spell.properties).toEqual(["vocal", "somatic", "material", "concentration"]);
      expect(fog.data.system.activities.cast.range).toMatchObject({ units: "self", override: true });
      // a radius follows the drinker's token
      expect(fog.data.system.activities.cast.target.template).toMatchObject({ type: "radius", size: "20" });
      expect(fog.data.system.activities.cast.duration).toMatchObject({ value: "1", units: "hour" });
    });
  });

  it("builds the wondrous items' uses, checks and attacks", () => {
    const urn = ob(ItemEnrichers.RoakesClayUrn, "Roake's Clay Urn", "wondrous");
    expect(urn.override.uses).toMatchObject({ max: "1", recovery: [] });
    expect(urn.activity).toMatchObject({ itemConsumeValue: "99 * @item.uses.spent", targetCount: "1", data: { range: { value: "30" } } });
    expect(urn.additionalActivities[0]).toMatchObject({ init: { name: "Spirit Sealed" }, overrides: { addItemConsume: true, itemConsumeValue: "1" } });

    const scarf = ob(ItemEnrichers.ScarfOfMuffling, "Scarf of Muffling", "wondrous");
    expect(scarf.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(scarf.activity).toMatchObject({ targetType: "creature", noTemplate: true, data: { range: { value: "60" } } });
    expect(scarf.additionalActivities[0].build.checkOverride).toMatchObject({ ability: "str", dc: { formula: "14" } });
    expect(effect(scarf, "Muffled")).toMatchObject({ activityMatch: "Throw the Scarf", statuses: ["Silenced"] });

    expect(ob(ItemEnrichers.PunchCard, "Punch Card", "wondrous").override.uses).toMatchObject({ max: "10", recovery: [] });

    const cassettes = ob(ItemEnrichers.SunbakedCassettes, "Sunbaked Cassettes", "wondrous");
    expect(cassettes.activity).toMatchObject({ noConsumeTargets: true, data: { roll: { formula: "1d4" } } });
    expect(cassettes.additionalActivities[0].overrides).toMatchObject({
      addItemConsume: true,
      itemConsumeValue: `(${ItemEnrichers.SunbakedCassettes.REFUND})`,
      additionalConsumptionTargets: [{ type: "spellSlots", target: "1", value: `-(${ItemEnrichers.SunbakedCassettes.REFUND})`, scaling: { mode: "level" } }],
      data: { consumption: { scaling: { allowed: true, max: "9" } } },
    });
    expect(cassettes.additionalActivities[1]).toMatchObject({
      init: { name: "Regain Pact Slot" },
      overrides: { addItemConsume: true, additionalConsumptionTargets: [{ type: "attribute", target: "spells.pact.value" }] },
    });

    // the refund (and the dawn use) is 1 only when the picked level has an expended slot
    const refund = (increase: number, slots: Record<number, [number, number]>) => {
      const formula = (ItemEnrichers.SunbakedCassettes.REFUND as string)
        .replaceAll("@scaling.increase", String(increase))
        .replace(/@spells\.spell(\d)\.(max|value)/g, (_match, level, key) => String((slots[Number(level)] ?? [0, 0])[key === "max" ? 0 : 1]))
        .replace(/\b(abs|min|max)\(/g, "Math.$1(");
      return new Function(`return ${formula};`)();
    };
    expect(refund(2, { 3: [2, 1] })).toBe(1);
    expect(refund(2, { 3: [2, 2], 4: [1, 0] })).toBe(0);
    expect(refund(3, { 3: [2, 2], 4: [1, 0] })).toBe(1);
    expect(refund(0, { 1: [4, 0] })).toBe(1);

    expect(effect(ob(ItemEnrichers.ScuttlingLantern, "Scuttling Lantern", "wondrous"), "Scuttling Lantern").changes)
      .toEqual([expect.objectContaining({ key: "token.light.bright", value: "30" }), expect.objectContaining({ key: "token.light.dim", value: "60" })]);

    const boots = ob(ItemEnrichers.SeaSinkBoots, "Sea Sink Boots", "consumable");
    expect(boots.documentStub).toMatchObject({ documentType: "equipment", parsingType: "wondrous" });
    expect(boots.stopDefaultActivity).toBe(true);
    expect(effect(boots, "Sea Sink Boots").options.transfer).toBe(true);
    expect(effect(boots, "Sea Sink Boots").changes.filter((change: any) => change.type === "downgrade")).toHaveLength(5);

    const lid = ob(ItemEnrichers.PotLid, "Pot Lid", "armor");
    expect(lid.type).toBe("attack");
    expect(lid.activity).toMatchObject({
      activationType: "bonus",
      data: { attack: { ability: "str" }, damage: { includeBase: false, parts: [{ custom: { formula: "1d4 + min(0, @mod)" }, types: ["bludgeoning"] }] } },
    });
    const hook = ob(ItemEnrichers.ShepherdCrook, "Shepherd Crook", "weapon").additionalActivities[0];
    expect(hook).toMatchObject({
      init: { name: "Hook", type: "check" },
      build: { checkOverride: { ability: "str" }, activationOverride: { type: "bonus" } },
      overrides: { data: { range: { value: "10", units: "ft" } } },
    });

    const split = ob(ItemEnrichers.SplinterWeapon, "Splinter Longbow", "weapon").additionalActivities[0];
    expect(split).toMatchObject({
      init: { name: "Split Shot", type: "attack" },
      build: { includeBaseDamage: true },
      overrides: { data: { attackRollPerTarget: "never", target: { affects: { type: "creature", count: "2" } } } },
    });
  });

});

describe("Obojima: Tales from the Tall Grass item pass, batch 5 (2026-12-09)", () => {

  const ob = (Enricher: TEnricher, name: string, parsingType = "consumable") => named(Enricher, name, 160, {}, parsingType);
  const changes = (hint: any) => hint.changes.map((change: any) => [change.key, change.value, change.type]);

  /** A weapon's activities: one cast per Eclipse Power, plus `extra`. */
  function castActivities(name: string, extra: Record<string, any> = {}): any {
    const cast = (spell: string) => ({ type: "cast", name: `${spell} (${name})`, activation: {}, uses: {}, consumption: { targets: [] } });
    return { darkness: cast("Darkness"), daylight: cast("Daylight"), ...extra };
  }

  it("keeps a Sun and Moon weapon's base abilities beside the family's properties and Eclipse casts", () => {
    for (const [Enricher, name, own] of [
      [ItemEnrichers.FanOfTheSunAndMoon, "Fan of the Sun and Moon", "Deflect"],
      [ItemEnrichers.FryingPanOfTheSunAndMoon, "Frying Pan of the Sun and Moon", "Guard"],
      [ItemEnrichers.ShepherdCrookOfTheSunAndMoon, "Shepherd Crook of the Sun and Moon", "Hook"],
      [ItemEnrichers.UmbrellaOfTheSunAndMoon, "Umbrella of the Sun and Moon", "Break Fall"],
      [ItemEnrichers.VertebraeSwordOfTheSunAndMoon, "Vertebrae Sword of the Sun and Moon", "Rake"],
    ] as [TEnricher, string, string][]) {
      const weapon = ob(Enricher, name, "weapon");
      expect(names(weapon)).toEqual([own, "Lunar Weapon", "Solar Amulet"]);
      expect(weapon.override.retainActivityUseSpent).toBe(true);
      const solar = weapon.additionalActivities.find((activity: any) => activity.init?.name === "Solar Amulet");
      expect(solar.init.type).toBe("heal");
      expect(solar.build).toMatchObject({ generateDamage: false, generateHealing: true, healingPart: { custom: { formula: "3" }, types: ["healing"] } });
      expect(solar.overrides.data.damage).toBeUndefined();
    }
    expect(effect(ob(ItemEnrichers.FryingPanOfTheSunAndMoon, "Frying Pan of the Sun and Moon", "weapon"), "Frying Pan Guard")).toBeDefined();
    expect(ob(ItemEnrichers.VertebraeSwordOfTheSunAndMoon, "Vertebrae Sword of the Sun and Moon", "weapon").override.uses.max).toBe("5");
  });

  it("keeps the Lunar Umbrella's Break Fall and the Lunar Vertebrae Sword's rake uses beside the night override", () => {
    const lunarSword = ob(ItemEnrichers.LunarVertebraeSword, "Lunar Vertebrae Sword", "weapon");
    expect(lunarSword.override.uses).toMatchObject({ max: "5" });
    expect(typeof lunarSword.override.func).toBe("function");
    expect(names(lunarSword)).toContain("Rake");
    expect(names(ob(ItemEnrichers.LunarUmbrella, "Lunar Umbrella", "weapon"))).toContain("Break Fall");
  });

  it("gives the Sun and Moon casts their own dawn and dusk uses, and puts Rake back on the sword's uses", async () => {
    const sword = ob(ItemEnrichers.VertebraeSwordOfTheSunAndMoon, "Vertebrae Sword of the Sun and Moon", "weapon");
    sword.data.system.activities = castActivities("Vertebrae Sword of the Sun and Moon", {
      rake: { type: "damage", name: "Rake", uses: { spent: 0, max: "1", recovery: [{ period: "dawn" }] }, consumption: { targets: [{ type: "activityUses", value: "1" }] } },
    });
    await sword.cleanup();
    const { darkness, daylight, rake } = sword.data.system.activities;
    expect(darkness.uses.recovery[0].period).toBe("dawn");
    expect(darkness.target.template).toMatchObject({ type: "sphere", size: "60" });
    expect(daylight.uses.recovery[0].period).toBe("dusk");
    expect(rake.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(rake.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
  });

  it("builds the Umbrella's Break Fall, the Shielding reaction and the Vertebrae Sword's rakes", () => {
    const umbrella = ob(ItemEnrichers.Umbrella, "Umbrella", "weapon").additionalActivities[0];
    expect(umbrella).toMatchObject({
      init: { name: "Break Fall", type: "utility" },
      build: { activationOverride: { type: "reaction" } },
      overrides: { data: { roll: { formula: "2 * @prof" } } },
    });
    const shielding = ob(ItemEnrichers.UmbrellaOfShielding, "Umbrella of Shielding", "weapon");
    expect(names(shielding)).toEqual(["Break Fall", "Shield"]);
    expect(effect(shielding, "Umbrella of Shielding")).toMatchObject({ activityMatch: "Shield", options: { expiry: "turnEnd" } });
    expect(changes(effect(shielding, "Umbrella of Shielding"))).toEqual([["system.attributes.ac.bonus", "+5", "add"]]);
    const sword = ob(ItemEnrichers.VertebraeSword, "Vertebrae Sword", "weapon");
    expect(sword.override.uses).toMatchObject({ max: "5", recovery: [] });
    expect(sword.additionalActivities[0]).toMatchObject({
      init: { name: "Rake", type: "damage" },
      build: { activationOverride: { type: "bonus" } },
      overrides: { addItemConsume: true, data: { damage: { parts: [{ number: 1, denomination: 8, types: ["piercing"] }] } } },
    });
    const wok = ob(ItemEnrichers.TravelWok, "Travel Wok", "weapon");
    expect(names(wok)).toEqual(["Guard", "Wok Food"]);
    expect(wok.additionalActivities[1].overrides).toMatchObject({ addItemConsume: true, data: { healing: { number: 1, denomination: 6, types: ["temphp"] } } });
  });

  it("tracks the flavour potions on the drinker", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.TinyTelekinesis, "Tiny Telekinesis"],
      [ItemEnrichers.VocalStranger, "Vocal Stranger"],
      [ItemEnrichers.WaterBreathing, "Water Breathing"],
      [ItemEnrichers.WeaponMastersElixir, "Weapon Master's Elixir"],
      [ItemEnrichers.WonderJuice, "Wonder Juice"],
      [ItemEnrichers.UnknownElixir, "Unknown Elixir"],
      [ItemEnrichers.WrathfulSpirit, "Wrathful Spirit"],
    ] as [TEnricher, string][]) {
      const potion = ob(Enricher, name);
      expect(potion.override.trackingEffect).toBe(true);
      expect(potion.activity).toMatchObject({ name: "Drink", targetType: "self", rangeSelf: true });
    }
    expect(ob(ItemEnrichers.WrathfulSpirit, "Wrathful Spirit").activity.data.roll).toMatchObject({ formula: "2d8", name: "Extra Force Damage" });
  });

  it("drinks Thunderbelch, Tunnel Vision and Withered Will as self-enchantments revealing their follow-ups", () => {
    for (const [Enricher, name, riders, duration] of [
      [ItemEnrichers.Thunderbelch, "Thunderbelch", ["Belch Delay", "Belch"], { value: "5", units: "round", expiry: "turnEnd" }],
      [ItemEnrichers.TunnelVision, "Tunnel Vision", ["Fixated Strike"], { value: "1", units: "minute" }],
      [ItemEnrichers.WitheredWill, "Withered Will", ["Withering Vapor"], { value: "1", units: "minute" }],
    ] as [TEnricher, string, string[], any][]) {
      const potion = ob(Enricher, name);
      expect(potion.type).toBe("enchant");
      expect(potion.activity.data.duration).toMatchObject(duration);
      expect(potion.effects[1].data.flags.ddbimporter.activityRiders).toEqual(riders.map(itemActivityId));
    }
    const belch = ob(ItemEnrichers.Thunderbelch, "Thunderbelch");
    expect(belch.additionalActivities[1].overrides.data).toMatchObject({
      save: { ability: ["con"], dc: { formula: "14" } },
      damage: { onSave: "half", parts: [{ number: 3, denomination: 8, types: ["thunder"] }] },
      target: { template: { type: "radius", size: "10" } },
    });
    expect(effect(belch, "Thunderbelch: Deafened")).toMatchObject({ statuses: ["Deafened"], options: { expiry: "sourceEnd" } });
    const tunnel = ob(ItemEnrichers.TunnelVision, "Tunnel Vision");
    expect(changes(tunnel.effects[0])).toEqual([["system.attributes.ac.bonus", "-2", "add"]]);
    expect(tunnel.additionalActivities[0].overrides.allowCritical).toBe(true);
    const will = ob(ItemEnrichers.WitheredWill, "Withered Will");
    expect(will.additionalActivities[0].overrides.data).toMatchObject({
      uses: { max: "1", recovery: [{ period: "recharge", formula: "4" }] },
      save: { dc: { formula: "17" } },
      target: { template: { type: "cone", size: "60" } },
    });
    const withered = effect(will, "Withered");
    expect(withered.options.expiry).toBe("sourceStart");
    expect(changes(withered)).toEqual([["system.attributes.movement.multiplier", "0.5", "multiply"], ["attack", "-1", "dnd5e.advantage"]]);
    expect(withered.midiChanges).toHaveLength(1);
    expect(withered.ac5eChanges).toHaveLength(1);
  });

  it("builds the shared, poured and picked potions", () => {
    for (const [Enricher, name] of [[ItemEnrichers.TwinTelepathy, "Twin Telepathy"], [ItemEnrichers.TwinVision, "Twin Vision"]] as [TEnricher, string][]) {
      expect(ob(Enricher, name).activity).toMatchObject({ name: "Share", targetType: "creature", targetCount: "2" });
    }
    expect(effect(ob(ItemEnrichers.TwinVision, "Twin Vision"), "Twin Vision").options.durationSeconds).toBe(28800);
    const twin = ob(ItemEnrichers.TwinTelepathy, "Twin Telepathy");
    expect(twin.clearAutoEffects).toBe(true);
    expect(changes(effect(twin, "Twin Telepathy"))[0][1]).toMatch(/^;Telepathy/);
    expect(ob(ItemEnrichers.UnifiedMight, "Unified Might").activity.data.midiProperties).toEqual({ chooseEffects: true });
    const might = ob(ItemEnrichers.UnifiedMight, "Unified Might").effects;
    expect(might.map((hint: any) => changes(hint)[0])).toEqual(["str", "dex", "con", "int", "wis", "cha"]
      .map((ability) => [`system.abilities.${ability}.value`, "25", "upgrade"]));
    expect(might[0]).toMatchObject({ name: "Unified Might: Strength", options: { durationSeconds: 3600 } });
    const daisy = ob(ItemEnrichers.UpsADaisy, "Ups-A-Daisy");
    expect(daisy.activity).toMatchObject({ name: "Pour", activationType: "action", targetType: "creatureOrObject" });
    expect(effect(daisy, "Ups-A-Daisy: Awakened")).toMatchObject({ statuses: ["Charmed"], options: { durationSeconds: 31536000 } });
    expect(ob(ItemEnrichers.UncannyFocus, "Uncanny Focus").activity).toMatchObject({ name: "Drink", targetType: "self" });
  });

  it("spends a Talisman of the Phoenix charge on a failed death save", () => {
    const talisman = ob(ItemEnrichers.TalismanOfThePhoenix, "Talisman of the Phoenix");
    expect(talisman.override.uses).toMatchObject({ max: "4", recovery: [] });
    expect(talisman.activity).toMatchObject({ activationType: "special", addItemConsume: true, itemConsumeValue: "1" });
  });

  it("drinks Umi's Powerful Undertow or throws it for three water elementals", () => {
    expect(findSRDItemSummon("Umi's Powerful Undertow")).toMatchObject({
      activityName: "Throw",
      placement: "additional",
      profiles: [{ creature: "Water Elemental", count: "3" }],
    });
    const umi = ob(ItemEnrichers.UmisPowerfulUndertow, "Umi's Powerful Undertow");
    expect(umi.type).toBe("utility");
    expect(umi.activity).toMatchObject({ name: "Drink", targetType: "self" });
    const [thrown] = umi.additionalActivities;
    expect(thrown.init).toMatchObject({ name: "Throw", type: "summon" });
    expect(thrown.overrides).toMatchObject({ addItemConsume: true, data: { target: { affects: { type: "space" } }, range: { value: "30" } } });
    expect(effect(umi, "Umi's Powerful Undertow")).toMatchObject({ activityMatch: "Drink", options: { durationSeconds: 3600 } });
  });

});
