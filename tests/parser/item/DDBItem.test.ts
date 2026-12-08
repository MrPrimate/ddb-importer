// @vitest-environment jsdom
// Mock deep dependency chain for DDBItem
vi.mock("../../../src/parser/enrichers/mixins/DDBEnricherFactoryMixin", () => ({
  default: class {},
}));
vi.mock("../../../src/parser/activities/mixins/DDBActivityFactoryMixin", () => ({
  default: class {
    additionalActivities: any[] = [];
    data: any = null;
    activities: any[] = [];
    activityTypes: any[] = [];
    documentType: any = null;
    useMidiAutomations = false;
  },
}));
vi.mock("../../../src/parser/enrichers/DDBItemEnricher", () => ({
  default: class {
    init() {
      // Item unit tests do not initialise enrichment.
    }
    load() {
      // Item unit tests do not load document enrichers.
    }
  },
}));
vi.mock("../../../src/parser/activities/_module", () => ({
  DDBItemActivity: class {},
}));
vi.mock("../../../src/parser/item/MagicItemMaker", () => ({
  default: {},
}));
vi.mock("../../../src/effects/restrictions", () => ({
  addRestrictionFlags: vi.fn(),
}));

import DDBItem from "../../../src/parser/item/DDBItem";
import SystemHelpers from "../../../src/lib/SystemHelpers";
import { DICTIONARY } from "../../../src/config/_module";
import { JEWEL_OF_THREE_PRAYERS, NO_CHARGE_VESTIGE } from "../../_fixtures/ddb/vestiges";
import { setMockModules, setMockSettings } from "../../_setup/foundryMocks";

// =============================================================================
// getPublisherAmmunitionType* - Mage Hand Press and Grim Hollow ammunition, gated on the DDB
// source category so nothing outside that publisher is re-typed
// =============================================================================
describe("DDBItem publisher ammunition", () => {
  const MHP = 32;

  describe("getPublisherAmmunitionTypeByName", () => {
    it.each([
      // DDB ships count suffixes and prefixes
      ["Shells (10)", "shells"],
      ["Shot (10)", "shot"],
      ["Cannonballs (5)", "cannonballs"],
      ["Flares (5)", "flares"],
      ["Portable Cannonballs", "cannonballs"],
      // the module may append a legacy postfix
      ["Shells (10) (Legacy)", "shells"],
    ])("matches %s as %s", (name, expected) => {
      expect(DDBItem.getPublisherAmmunitionTypeByName(name, MHP)).toBe(expected);
    });

    // word boundaries, so a substring hit is not enough
    it.each(["Seashell", "Shell Coin", "Shotgun", "Flaregun"])("does not match %s", (name) => {
      expect(DDBItem.getPublisherAmmunitionTypeByName(name, MHP)).toBeNull();
    });

    it("returns null for the MHP bullets, which are the existing firearmBullet", () => {
      expect(DDBItem.getPublisherAmmunitionTypeByName("Bullets (10)", MHP)).toBeNull();
    });

    it("returns null for a non publisher source category", () => {
      expect(DDBItem.getPublisherAmmunitionTypeByName("Shells (10)", 2)).toBeNull();
      expect(DDBItem.getPublisherAmmunitionTypeByName("Cannonball", 249)).toBeNull();
      expect(DDBItem.getPublisherAmmunitionTypeByName("Shells (10)", null)).toBeNull();
    });

    it("returns null for an empty name", () => {
      expect(DDBItem.getPublisherAmmunitionTypeByName(null, MHP)).toBeNull();
      expect(DDBItem.getPublisherAmmunitionTypeByName("", MHP)).toBeNull();
    });
  });

  describe("getPublisherAmmunitionTypeByWeapon", () => {
    it.each([
      ["Double-Barrel Shotgun", "shells"],
      ["Pump Shotgun", "shells"],
      ["Blunderbuss", "shot"],
      ["Flare Gun", "flares"],
    ])("maps %s to %s", (weaponType, expected) => {
      expect(DDBItem.getPublisherAmmunitionTypeByWeapon(weaponType, MHP)).toBe(expected);
    });

    // handled by src/parser/enrichers/item/Cannon.ts, not the weapon table
    it("leaves the Cannon to its enricher", () => {
      expect(DDBItem.getPublisherAmmunitionTypeByWeapon("Cannon", MHP)).toBeNull();
    });

    it.each(["Handgun", "Magnum", "Gatling Gun", "Sniper Rifle", "Submachine Gun"])(
      "leaves %s to firearmBullet",
      (weaponType) => {
        expect(DDBItem.getPublisherAmmunitionTypeByWeapon(weaponType, MHP)).toBeNull();
      },
    );

    it("does not re-type a non publisher weapon of the same name", () => {
      expect(DDBItem.getPublisherAmmunitionTypeByWeapon("Shotgun", MHP)).toBeNull();
      expect(DDBItem.getPublisherAmmunitionTypeByWeapon("Pump Shotgun", 2)).toBeNull();
    });
  });

  describe("Grim Hollow", () => {
    const GH = 18;

    it.each([
      ["Bellows Cannister", "bellowsCannister"],
      ["Dragon Shot", "dragonShot"],
      ["Magazine", "magazine"],
    ])("matches %s as %s", (name, expected) => {
      expect(DDBItem.getPublisherAmmunitionTypeByName(name, GH)).toBe(expected);
    });

    // the blackpowder guns' Paper Cartridge Bullets stay firearmBullet
    it("leaves Paper Cartridge Bullets and the advanced arrows untyped", () => {
      expect(DDBItem.getPublisherAmmunitionTypeByName("Paper Cartridge Bullet", GH)).toBeNull();
      expect(DDBItem.getPublisherAmmunitionTypeByName("Arrow, Blessed", GH)).toBeNull();
    });

    it.each([
      ["Flame Bellows", "bellowsCannister"],
      ["Dragon Pistol", "dragonShot"],
      ["Dragon Rifle", "dragonShot"],
    ])("maps %s to %s", (weaponType, expected) => {
      expect(DDBItem.getPublisherAmmunitionTypeByWeapon(weaponType, GH)).toBe(expected);
    });

    // DDB's Ammunition notes name Bolt, Blowgun Needle and Bullet; Magazine (N) is a capacity
    it.each(["Repeater Crossbow", "Repeater Crossbow, Hand", "Repeater Crossbow, Heavy", "Repeater Needler", "Repeater Slinger"])(
      "leaves %s to its name-inferred ammunition",
      (weaponType) => {
        expect(DDBItem.getPublisherAmmunitionTypeByWeapon(weaponType, GH)).toBeNull();
      },
    );

    it("does not cross publishers", () => {
      expect(DDBItem.getPublisherAmmunitionTypeByWeapon("Blackpowder Pistol", GH)).toBeNull();
      expect(DDBItem.getPublisherAmmunitionTypeByName("Magazine", MHP)).toBeNull();
      expect(DDBItem.getPublisherAmmunitionTypeByName("Shells (10)", GH)).toBeNull();
    });
  });
});

// =============================================================================
// inferAmmunitionType - name based fallback for weapons and ammunition with no
// DICTIONARY.actor.proficiencies row (177 of DDB's 229 weapon types)
// =============================================================================
describe("DDBItem.unclaimedExtraDamageParts", () => {
  const part = (number: number, denomination: number, types: string[], bonus = "") => ({ number, denomination, bonus, types });

  it("keeps on-hit dice that no other activity rolls", () => {
    // Basilisk Dagger: 1d4 poison on a hit, beside a petrifying save with no damage
    const extras = [part(1, 4, ["poison"])];
    expect(DDBItem.unclaimedExtraDamageParts(extras as any, [{ name: "Save", damage: { parts: [] } } as any])).toEqual(extras);
  });

  it("leaves the dice a save or charged strike rolls to that activity", () => {
    const venom = [part(2, 10, ["poison"])];
    expect(DDBItem.unclaimedExtraDamageParts(venom as any, [{ name: "Save", damage: { parts: venom } } as any])).toEqual([]);
    const strike = [part(1, 6, ["force"])];
    expect(DDBItem.unclaimedExtraDamageParts(strike as any, [{ name: "Power Strike", damage: { parts: [part(1, 6, [])] } } as any])).toEqual([]);
  });

  it("is not claimed by different damage, a different bonus or a Restriction attack", () => {
    const extra = [part(1, 4, ["piercing"])];
    // Thornpiercer: the dagger's save rolls 1d4 + 2, the whip's grapple is a "Restriction:" attack
    const others = [
      { name: "Save", damage: { parts: [part(1, 4, ["piercing"], "2"), part(1, 4, ["cold"])] } },
      { name: "Restriction: if failed Grappled save", damage: { parts: [part(1, 4, ["piercing"])] } },
    ];
    expect(DDBItem.unclaimedExtraDamageParts(extra as any, others as any)).toEqual(extra);
  });
});

describe("DDBItem.critSubsetName", () => {
  it.each([
    ["on Crit vs. Undead when blade lodged in target at top of turn", "Extra Crit Damage vs Undead"],
    ["Extra critical hit damage against giants", "Extra Crit Damage vs Giants"],
  ])("names \"%s\" as \"%s\"", (restriction, name) => {
    expect(DDBItem.critSubsetName(restriction)).toBe(name);
  });

  it.each([
    // a save is the save's damage, and a plain critical hit is the attack's critical bonus
    "DC 17 Con saving throw for critical hit with this weapon against a non-construct or undead; target takes full damage",
    "when you score a Critical Hit",
    "against Undead",
  ])("leaves \"%s\" alone", (restriction) => {
    expect(DDBItem.critSubsetName(restriction)).toBeNull();
  });
});

describe("DDBItem.UNCONDITIONAL_RESTRICTION", () => {
  it.each(["additional on hit", "On hit", "on hit", "on a hit."])("puts \"%s\" dice on every hit", (restriction) => {
    expect(DDBItem.UNCONDITIONAL_RESTRICTION.test(restriction)).toBe(true);
  });

  it.each([
    "When you hit a creature with this weapon",
    "On hit with a ranged attack",
    "On hit, deals bonus damage to your chosen creature type.",
    "extra damage on hit per charge",
  ])("keeps \"%s\" as a Restriction attack", (restriction) => {
    expect(DDBItem.UNCONDITIONAL_RESTRICTION.test(restriction)).toBe(false);
  });
});

describe("DDBItem.attunementFor", () => {
  it("requires attunement when DDB says the item takes it", () => {
    expect(DDBItem.attunementFor({ canAttune: true, ddbName: "Wand of Paralysis" })).toBe("required");
    expect(DDBItem.attunementFor({ isAttuned: true, ddbName: "Wand of Paralysis" })).toBe("required");
    expect(DDBItem.attunementFor({ ddbName: "Rope" })).toBeNull();
  });

  it("makes a Spell Gem's attunement optional, by DDB's name whatever the nickname", () => {
    expect(DDBItem.attunementFor({ canAttune: true, ddbName: "Spell Gem (Ruby)" })).toBe("optional");
  });
});

describe("DDBItem.restrictionIncludesBase", () => {
  it("adds the weapon's damage when a sentence names the modifier's dice as extra damage", () => {
    expect(DDBItem.restrictionIncludesBase("<p>Against a goblin, the blade deals an extra 2d6 cold damage.</p>", "2d6")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d4 fire damage.</p>", "1d4")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d6 force damage, or an extra 3d6 against a golem.</p>", "3d6")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d6 acid damage.</p><p>That extra damage increases to 2d6 at night.</p>", "2d6")).toBe(true);
  });

  it("rolls the restricted damage alone when the extra damage sentence names other dice, or none is extra", () => {
    // damage to the wielder, or a separate effect DDB filed as a restriction
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d6 force damage. You take 4d6 force damage when it backfires.</p>", "4d6")).toBe(false);
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d8 fire damage.</p>", "1")).toBe(false);
    expect(DDBItem.restrictionIncludesBase("<p>Against a goblin, the blade deals 2d6 cold damage.</p>", "2d6")).toBe(false);
    expect(DDBItem.restrictionIncludesBase(null, "2d6")).toBe(false);
  });

  it("reads \"plus an extra\", inline markup, HTML spaces, flat amounts and formula spacing", () => {
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals the axe's damage plus an extra 2d12 slashing damage to a troll.</p>", "2d12")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals <em>an extra</em> 1d6 cold damage.</p>", "1d6")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes&#160;an extra 1d6 cold damage.</p>", "1d6")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 2 fire damage.</p>", "2", { damageTypes: ["fire"] })).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d4+2 fire damage.</p>", "1d4 + 2")).toBe(true);
    // a soft break or a source line break inside the clause is a space; blocks never join a formula
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra<br>1d8 fire damage.</p>", "1d8")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra\n1d8 fire damage.</p>", "1d8")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra 1d8</p><p>+ 2 when it glows.</p>", "1d8 + 2")).toBe(false);
    // a break before a bullet still ends the line, so a failed save's line is not the next line's prefix
    const lines = "<p>On a failed save, it takes 2d6 cold damage<br>• a hit deals an extra 2d6 cold damage</p>";
    expect(DDBItem.restrictionIncludesBase(lines, "2d6", { damageTypes: ["cold"] })).toBe(true);
    // so does a break after a stop with a closing tag between
    const tagged = "<p>On a failed save, it takes 2d6 cold damage <em>and more:</em><br>a hit deals an extra 2d6 cold damage</p>";
    expect(DDBItem.restrictionIncludesBase(tagged, "2d6", { damageTypes: ["cold"] })).toBe(true);
    // a minus before a number after a break is the formula's, not a bullet
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra 1d4<br>- 2 fire damage.</p>", "1d4 - 2")).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra 1d4<br>-&nbsp;2 fire damage.</p>", "1d4 - 2")).toBe(true);
    // a flat amount is the damage, not any number in the sentence
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d6 fire damage for 2 rounds.</p>", "2")).toBe(false);
  });

  it("finds a tier of a per-step extra die the text never prints", () => {
    const text = "<p>A hit takes an extra 1d4 force damage for each size the target is larger than you, to a maximum of 3d4.</p>";
    expect(DDBItem.restrictionIncludesBase(text, "2d4")).toBe(true);
  });

  it("keeps damage to the wielder, an area or a save, and another damage type, apart from the hit", () => {
    // the same dice as the on-hit extra
    const text = "<p>A hit deals an extra 1d6 piercing damage. On a miss, you take 1d6 acid damage.</p>";
    expect(DDBItem.restrictionIncludesBase(text, "1d6", { restriction: "To self", damageTypes: ["acid"] })).toBe(false);
    expect(DDBItem.restrictionIncludesBase(text, "1d6", { restriction: "Creatures in a 10-foot radius", damageTypes: ["fire"] })).toBe(false);
    expect(DDBItem.restrictionIncludesBase(text, "1d6", { restriction: "On a failed Dexterity save", damageTypes: ["fire"] })).toBe(false);
    expect(DDBItem.restrictionIncludesBase(text, "1d6", { restriction: "On a miss", damageTypes: ["acid"] })).toBe(false);
    expect(DDBItem.restrictionIncludesBase(text, "1d6", { restriction: "Against a beast", damageTypes: ["piercing"] })).toBe(true);
    // a sentence offering a choice of types names the modifier's
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra 1d6 fire or lightning damage.</p>", "1d6", { damageTypes: ["lightning"] })).toBe(true);
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra 1d6 Cold or 1d6 Fire damage.</p>", "1d6", { damageTypes: ["cold"] })).toBe(true);
  });

  it("keeps a hit whose save only imposes a condition, and a charge in a straight line", () => {
    const text = "<p>A hit deals an extra 1d8 poison damage and the target must make a DC 13 Constitution saving throw.</p>";
    expect(DDBItem.restrictionIsNotAHit("DC 13 Constitution save or become poisoned")).toBe(false);
    expect(DDBItem.restrictionIsNotAHit("Con. Save: DC 13, Fail: Poisoned 1 min")).toBe(false);
    expect(DDBItem.restrictionIsNotAHit("Target must succeed on a saving throw or have its speed reduced to 0")).toBe(false);
    expect(DDBItem.restrictionIsNotAHit("DC 13 Dexterity save for half damage")).toBe(true);
    expect(DDBItem.restrictionIsNotAHit("30 ft. Cone")).toBe(true);
    // a condition the save is named for, a save that decides the damage, an area, damage to the wielder
    expect(DDBItem.restrictionIsNotAHit("if failed Grappled save - Escape check: DC 17")).toBe(true);
    expect(DDBItem.restrictionIsNotAHit("Wis. Save: DC 15 unless the target is Deafened")).toBe(true);
    expect(DDBItem.restrictionIsNotAHit("DC 17 Constitution for Half Damage")).toBe(true);
    expect(DDBItem.restrictionIsNotAHit("Each creature in the area must succeed on a save or be grappled")).toBe(true);
    expect(DDBItem.restrictionIsNotAHit("Taken by you if you fail")).toBe(true);
    expect(DDBItem.restrictionIsNotAHit("first hit each turn; gain half damage as Temp HP")).toBe(false);
    expect(DDBItem.restrictionIsNotAHit("Con save; Half damage on success")).toBe(true);
    // a condition's immunity and a hit on each creature are still the hit's
    expect(DDBItem.restrictionIsNotAHit("DC 13 Con save or be poisoned unless immune to poison")).toBe(false);
    expect(DDBItem.restrictionIsNotAHit("Once per turn against each creature you hit")).toBe(false);
    expect(DDBItem.restrictionIsNotAHit("Each creature of your choice within 10 feet")).toBe(true);
    expect(DDBItem.restrictionIsNotAHit("Each other creature within 5 feet of the target")).toBe(true);
    expect(DDBItem.restrictionIncludesBase(text, "1d8", { restriction: "DC 13 Con save or become poisoned", damageTypes: ["poison"] })).toBe(true);
    const charge = "<p>If you move 20 feet in a straight line and then hit, the target takes an extra 2d8 piercing damage.</p>";
    expect(DDBItem.restrictionIncludesBase(charge, "2d8", { restriction: "Move in a straight line first", damageTypes: ["piercing"] })).toBe(true);
  });

  it("keeps an extra that a save or an area deals apart from the hit", () => {
    const failed = "<p>Each creature must make a Dexterity save. On a failed save, a creature takes 4d8 fire damage, plus an extra 2d8 fire damage.</p>";
    expect(DDBItem.restrictionIncludesBase(failed, "2d8", { damageTypes: ["fire"] })).toBe(false);
    const orTake = "<p>On a hit, the target must succeed on a DC 13 Constitution saving throw or take an extra 2d8 poison damage.</p>";
    expect(DDBItem.restrictionIncludesBase(orTake, "2d8", { damageTypes: ["poison"] })).toBe(false);
    // light in a radius is no area of damage
    const light = "<p>It sheds light in a 20-foot radius, and a bolt fired from it deals an extra 1d6 fire damage on a hit.</p>";
    expect(DDBItem.restrictionIncludesBase(light, "1d6", { damageTypes: ["fire"] })).toBe(true);
    // a later "or take an extra" in the same sentence as an on-hit extra is the save's
    const both = "<p>A hit deals an extra 1d6 poison damage, and the target must succeed on a saving throw or take an extra 2d6 poison damage.</p>";
    expect(DDBItem.restrictionIncludesBase(both, "1d6", { damageTypes: ["poison"] })).toBe(true);
    expect(DDBItem.restrictionIncludesBase(both, "2d6", { damageTypes: ["poison"] })).toBe(false);
    // a block starting in lowercase is still its own sentence, so its type is not the extra's
    const blocks = "<p>A hit takes an extra 1d6 cold damage.</p><ul><li>fire damage when it burns</li></ul>";
    expect(DDBItem.restrictionIncludesBase(blocks, "1d6", { damageTypes: ["fire"] })).toBe(false);
  });

  it("matches the whole amount and steps, and a restriction's choice of types", () => {
    expect(DDBItem.restrictionIncludesBase("<p>A hit takes an extra 1d4+2 fire damage.</p>", "2", { damageTypes: ["fire"] })).toBe(false);
    const oncePerTurn = "<p>Once per turn, a hit takes an extra 1d6 cold damage. The bonus can't exceed a maximum of 3d8.</p>";
    expect(DDBItem.restrictionIncludesBase(oncePerTurn, "2d6", { damageTypes: ["cold"] })).toBe(false);
    const switched = "<p>A hit deals an extra 1d6 cold damage. You can make it fire damage instead.</p>";
    expect(DDBItem.restrictionIncludesBase(switched, "1d6", { restriction: "Cold or Fire your choice", damageTypes: ["fire"] })).toBe(true);
    expect(DDBItem.restrictionIncludesBase(switched, "1d6", { restriction: "Hits a wall", damageTypes: ["bludgeoning"] })).toBe(false);
    // a subtype that is no damage type
    expect(DDBItem.restrictionIncludesBase("<p>A hit deals an extra 2d8 cold damage.</p>", "2d8", { damageTypes: ["melee-attacks"] })).toBe(true);
  });
});

describe("DDBItem.restrictionName", () => {
  it.each([
    ["if the target is a Construct, an Elemental, or a Giant.", "Restriction: targets a Construct, an Elemental, or a Giant."],
    ["If the target is a Dragon.", "Restriction: Targets a Dragon."],
    ["if the target is a structure", "Restriction: targets a structure"],
    // no article to carry over, or a different wording, stays as DDB wrote it
    ["if the target is human", "Restriction: if the target is human"],
    ["When you hit a Giant", "Restriction: When you hit a Giant"],
  ])("names \"%s\" as \"%s\"", (restriction, name) => {
    expect(DDBItem.restrictionName(restriction)).toBe(name);
  });
});

describe("DDBItem.NATURAL_TWENTY_RESTRICTION", () => {
  it.each([
    "When you roll a 20 on an attack roll against a Large or smaller creature",
    "If you roll a 20 on the attack roll",
    "When you roll a 20 on the d20 for an attack roll the target takes an extra 21 Necrotic damage.",
    "on attack roll of 20 - (Large or smaller creatures) Con. Save: 17 to avoid HP max reduction, half on failure",
    "On a roll of 20",
    "On roll of 20 to hit",
    // the 2014 DDB wording (Sword of Sharpness, Vicious weapons, Life Stealing)
    "20 on the Attack Roll",
    "20 on the Attack Roll, Not Construct or Undead",
    "When you score a critical hit; target can't take reactions until the start of its next turn",
    "when you score a Critical Hit",
    "On critical hit. Prone creatures critical hit on 19, 20.",
  ])("treats \"%s\" as the attack's own natural 20", (restriction) => {
    expect(DDBItem.NATURAL_TWENTY_RESTRICTION.test(restriction)).toBe(true);
  });

  it.each([
    // a further condition beyond the 20
    "When you use a starlit arrow and roll a 20 on an attack roll made with this weapon",
    "at start of target's turn after a roll of 20 for 1d4 turns, target Speed halved",
    "if acid from roll of 20 ignites",
    "on Crit vs. Undead when blade lodged in target at top of turn",
    "Extra critical hit damage against giants",
    "When you hit a Giant",
  ])("leaves \"%s\" as a Restriction attack", (restriction) => {
    expect(DDBItem.NATURAL_TWENTY_RESTRICTION.test(restriction)).toBe(false);
  });
});

describe("DDBItem.CRITICAL_HIT_RESTRICTION", () => {
  it.each([
    "When you score a critical hit; target can't take reactions until the start of its next turn",
    "when you score a Critical Hit",
    "On critical hit. Prone creatures critical hit on 19, 20.",
  ])("folds \"%s\" whatever the natural 20 setting says", (restriction) => {
    expect(DDBItem.CRITICAL_HIT_RESTRICTION.test(restriction)).toBe(true);
  });

  it.each([
    "When you roll a 20 on an attack roll against a Large or smaller creature",
    "If you roll a 20 on the attack roll",
    "On a roll of 20",
    "20 on the Attack Roll, Not Construct or Undead",
  ])("leaves the roll of 20 \"%s\" to the natural 20 setting", (restriction) => {
    expect(DDBItem.NATURAL_TWENTY_RESTRICTION.test(restriction)).toBe(true);
    expect(DDBItem.CRITICAL_HIT_RESTRICTION.test(restriction)).toBe(false);
  });
});

describe("DDBItem.inferAmmunitionType", () => {
  it.each([
    // the reported case, plus other third party firearms
    ["Gatling Gun", "firearmBullet"],
    ["Magnum", "firearmBullet"],
    ["Submachine Gun", "firearmBullet"],
    ["Blunderbuss (Steinhardt's)", "firearmBullet"],
    ["Palm Pistol (Exandria)", "firearmBullet"],
    ["Magitech Revolver", "firearmBullet"],
    ["Musket (Wooden Bullets)", "firearmBullet"],
    ["Bad News (Exandria)", "firearmBullet"],
    // energy weapons
    ["Laser Pistol", "energyCell"],
    ["Blaster", "energyCell"],
    ["Antimatter Rifle", "energyCell"],
    // conventional ranged weapons
    ["Repeater Crossbow, Heavy", "crossbowBolt"],
    ["Light Crossbow (Wooden Bolts)", "crossbowBolt"],
    ["Composite Longbow", "arrow"],
    ["Shortbow (Wooden Arrows)", "arrow"],
    // the tommybows are repeating crossbows (Heliana's Guide to Monster Hunting)
    ["Tommybow, heavy", "crossbowBolt"],
    ["Hoopak", "slingBullet"],
    ["Repeater Needler", "blowgunNeedle"],
  ])("infers %s as %s", (name, expected) => {
    expect(DDBItem.inferAmmunitionType(name)).toBe(expected);
  });

  it.each([
    ["Bullets, Renaissance", "firearmBullet"],
    ["Energy Cells, +2", "energyCell"],
    ["Sling Bullets", "slingBullet"],
    ["Crossbow Bolts", "crossbowBolt"],
    ["Blowgun Needles", "blowgunNeedle"],
    ["Unbreakable Arrow", "arrow"],
    // plausible third party ammunition names with no dictionary row
    ["Shotgun Shells", "firearmBullet"],
    ["Cartridges", "firearmBullet"],
    ["Buckshot", "firearmBullet"],
  ])("infers ammunition item %s as %s", (name, expected) => {
    expect(DDBItem.inferAmmunitionType(name)).toBe(expected);
  });

  // the dictionary list is ordered and first match wins
  it("prefers sling over the firearm patterns", () => {
    expect(DDBItem.inferAmmunitionType("Slingshot")).toBe("slingBullet");
  });

  it("prefers crossbow over bow", () => {
    expect(DDBItem.inferAmmunitionType("Repeater Crossbow")).toBe("crossbowBolt");
  });

  it("returns null for a melee weapon name", () => {
    expect(DDBItem.inferAmmunitionType("Ulfberht Blade")).toBeNull();
  });

  it("returns the first text that matches", () => {
    expect(DDBItem.inferAmmunitionType("Ulfberht Blade", "Gatling Gun")).toBe("firearmBullet");
  });

  it("skips empty and nullish texts", () => {
    expect(DDBItem.inferAmmunitionType(null, undefined, "", "Longbow")).toBe("arrow");
    expect(DDBItem.inferAmmunitionType(null, undefined, "")).toBeNull();
  });
});

// =============================================================================
// getRechargeFormula - static method for parsing charge recharge formulas
// =============================================================================
describe("DDBItem.getRechargeFormula", () => {
  it("returns maxCharges for empty description", () => {
    expect(DDBItem.getRechargeFormula("", 7)).toBe("7");
  });

  it("returns maxCharges for null description", () => {
    expect(DDBItem.getRechargeFormula(null as any, 5)).toBe("5");
  });

  it("extracts dice formula from 'regains 1d6 + 1 expended charges'", () => {
    expect(DDBItem.getRechargeFormula("The staff regains 1d6 + 1 expended charges daily at dawn.", 10)).toBe("1d6 + 1");
  });

  it("extracts fixed number from 'regains 3 expended charges'", () => {
    expect(DDBItem.getRechargeFormula("It regains 3 expended charges at dawn.", 7)).toBe("3");
  });

  it("extracts last-ditch dice formula", () => {
    expect(DDBItem.getRechargeFormula("Roll 1d4 + 1 to determine recovery.", 5)).toBe("1d4 + 1");
  });

  it("returns maxCharges for next-dawn restriction with no formula", () => {
    expect(DDBItem.getRechargeFormula("This property can't be used this way again until the next dawn.", 1)).toBe("1");
  });

  it("returns maxCharges when no patterns match", () => {
    expect(DDBItem.getRechargeFormula("A magical sword of great power.", 3)).toBe("3");
  });

  it("reads an unspaced formula with no 'expended'", () => {
    expect(DDBItem.getRechargeFormula("The rod regains 1d4+1 charges daily at dawn.", 5)).toBe("1d4+1");
  });

  it("recovers every charge when the item regains all of them, whatever other numbers its properties regain", () => {
    const text = "The wand has 7 charges and regains all expended charges daily at dawn. Healing Light: the creature regains 10 hit points for each charge you spend.";
    expect(DDBItem.getRechargeFormula(text, 7)).toBe("7");
    expect(DDBItem.getRechargeFormula("The creature regains 10 hit points. The wand regains 1 expended charge daily at dawn.", 3)).toBe("1");
  });

  it("keeps the daily formula when regaining all charges is a later upgrade", () => {
    const text = "The visor regains 1d3 expended charges daily at dawn. While attuned to both pieces, it regains all expended charges daily at dawn, instead of 1d3.";
    expect(DDBItem.getRechargeFormula(text, 3)).toBe("1d3");
    // a plural subject ("the pants regain")
    expect(DDBItem.getRechargeFormula("The pants regain 1d3 expended charges daily at dawn. With the set, they regain all expended charges instead.", 3)).toBe("1d3");
  });

  it("reads charges named with 'of its' or 'its'", () => {
    expect(DDBItem.getRechargeFormula("The staff regains 1d6 of its expended charges daily at dawn.", 10)).toBe("1d6");
    expect(DDBItem.getRechargeFormula("The boots regain 1 expended charge daily at dawn.", 4)).toBe("1");
    expect(DDBItem.getRechargeFormula("The mythallar regains all its expended charges at dawn. A creature takes 2d6 damage.", 10)).toBe("10");
  });
});

// =============================================================================
// spellIgnoresConcentration - item text freeing a granted spell from concentration
// =============================================================================
describe("DDBItem.spellIgnoresConcentration", () => {
  it("matches a parenthetical naming the spell", () => {
    const description = "<p>When you use the widget, you gain the effect of the <em>Glow</em> spell (no Concentration required).</p>";
    expect(DDBItem.spellIgnoresConcentration(description, "Glow")).toBe(true);
  });

  it("matches a curly apostrophe with no spell named", () => {
    const description = "<p>You can cast Glow from the widget.</p><p>The spell doesn’t require concentration.</p>";
    expect(DDBItem.spellIgnoresConcentration(description, "Glow")).toBe(true);
  });

  it.each([
    "You can cast Glow from it without requiring concentration.",
    "You can cast Glow on yourself, requiring no Concentration.",
    "The Glow spell no longer requires Concentration.",
    "These spells do not require your concentration.",
    "Glow cast this way (save DC 15, no concentration required) lasts 1 minute.",
    "The widget casts Glow and maintains concentration on it so that you don't have to.",
    "It chooses when to cast the spell and maintains concentration on it so that you don' t have to.",
  ])("matches %s", (description) => {
    expect(DDBItem.spellIgnoresConcentration(description, "Glow")).toBe(true);
  });

  it.each([
    "When Glow is cast using the widget, it lasts 1 hour, provided you maintain concentration on the spell.",
    "You deal extra damage to creatures under a spell you cast that requires Concentration.",
    "You can cast Glow from the widget.",
    "A creature you speak to is calmed, as if affected by the Glow spell (no concentration required).",
  ])("does not match %s", (description) => {
    expect(DDBItem.spellIgnoresConcentration(description, "Glow")).toBe(false);
  });

  it("only frees the spell a sentence names when the item grants several", () => {
    const description = "You can cast Glow from the widget. You can also cast Shimmer (no Concentration required).";
    expect(DDBItem.spellIgnoresConcentration(description, "Glow", ["Shimmer"])).toBe(false);
    expect(DDBItem.spellIgnoresConcentration(description, "Shimmer", ["Glow"])).toBe(true);
  });

  it("ignores a legacy postfix on the spell name", () => {
    expect(DDBItem.spellIgnoresConcentration("You gain the effect of Glow (no Concentration required).", "Glow (Legacy)", ["Shimmer"])).toBe(true);
  });
});

// =============================================================================
// getMagicItemResetType - static method for determining reset period
// =============================================================================
describe("DDBItem.textChargeCount", () => {
  it.each([
    ["<p>The wand has 7 charges.</p>", 7],
    ["<p>The cube starts with 10 charges.</p>", 10],
    ["<p>The chime can be used ten times.</p>", 10],
    ["<p>It can be used 3 times before it crumbles.</p>", 3],
    ["<p>The pouch has twelve charges.</p>", 12],
    ["<p>A plain magical trinket.</p>", null],
    ["<p>Placing a full energy cell in the pistol gives the pistol 10 charges. Once the pistol has 0 charges, you can replace the energy cell.</p>", 10],
    ["<p>Once the belt has 0 charges, replace its cell. A full cell gives it 10 charges.</p>", 10],
    ["<p>Once the belt has 0 charges, replace its cell.</p>", null],
    ["<p>The bracers have a total of 7 charges and regain all expended charges daily at dawn.</p>", 7],
    ["<p>The staff gains 8 charges and regains 1d6 + 2 expended charges daily at dawn.</p>", 8],
    ["<p>The staff regains 2 charges when you finish a long rest.</p>", null],
  ])("reads %s", (description, expected) => {
    expect(DDBItem.textChargeCount(description)).toBe(expected);
  });
});

describe("DDBItem.textStatesChargePool", () => {
  it.each([
    ["<p>The wand has 7 charges.</p>", true],
    ["<p>The cube can hold up to five charges.</p>", true],
    ["<p>The lamp starts with 3 charges.</p>", true],
    ["<p>If the blade has no charges, nothing happens.</p>", false],
    ["<p>The staff has insufficient charges for that.</p>", false],
    ["<p>Once the pistol has 0 charges, it can't fire.</p>", false],
  ])("reads %s", (description, expected) => {
    expect(DDBItem.textStatesChargePool(description)).toBe(expected);
  });
});

describe("DDBItem.textScalesSpellCharges", () => {
  it.each([
    ["<p>The spell's level rises by one for each additional charge you expend.</p>", true],
    ["<p>Expend any number of charges, with the number of charges determining the spell's level.</p>", true],
    ["<p>You can expend 3 charges to cast Fireball.</p>", false],
    ["<p>Cure wounds (1 charge per spell level, up to 4th).</p>", true],
  ])("reads %s", (description, expected) => {
    expect(DDBItem.textScalesSpellCharges(description)).toBe(expected);
  });
});

describe("DDBItem.descriptionSpellOwnCount", () => {
  it("reads the property's count, raised by a rarity tier the item meets", () => {
    const html = "<p>Gloom (Rare+). You can cast Glow from the widget. This property can be used twice (Very Rare+: four times), regaining all expended uses daily at dusk.</p>";
    expect(DDBItem.descriptionSpellOwnCount(html, "Glow", "Rare")).toBe(2);
    expect(DDBItem.descriptionSpellOwnCount(html, "Glow", "Very Rare")).toBe(4);
    expect(DDBItem.descriptionSpellOwnCount(html, "Glow", "Legendary")).toBe(4);
    expect(DDBItem.descriptionSpellOwnLimit(html, "Glow")).toBe("dusk");
    expect(DDBItem.descriptionSpellOwnCount("<p>You can cast Glow from it three times.</p>", "Glow")).toBeNull();
    expect(DDBItem.descriptionSpellOwnCount("<p>You can cast Glow. This property can be used 6 times.</p>", "Glow")).toBe(6);
    expect(DDBItem.descriptionSpellOwnCount("<p>You can cast Glow from it. It can be used to cast this spell three times, regaining all expended uses daily at dusk.</p>", "Glow")).toBe(3);
  });
});

describe("DDBItem.descriptionOtherCastHasOwnLimit", () => {
  it("reads another casting property's own limit from the text alone", () => {
    const html = "<p>Gloom (Rare+). You can cast Gloom from it. Once this property is used, it can't be used again until the next dusk.</p>"
      + "<p>Glow (Very Rare+). You can cast Glow from it.</p>";
    expect(DDBItem.descriptionOtherCastHasOwnLimit(html, "Glow")).toBe(true);
    expect(DDBItem.descriptionOtherCastHasOwnLimit("<p>You can cast Glow from it. This property can be used three times.</p><p>You can cast Gloom from it.</p>", "Gloom")).toBe(true);
    // a general limit paragraph casts nothing, and the spell's own paragraph is not another's
    expect(DDBItem.descriptionOtherCastHasOwnLimit("<p>You can cast Glow from it.</p><p>Once this property has been used, it can't be used again until the next dawn.</p>", "Glow")).toBe(false);
    expect(DDBItem.descriptionOtherCastHasOwnLimit("<p>You can cast Glow from it. It can't be used again until the next dawn.</p>", "Glow")).toBe(false);
    expect(DDBItem.descriptionOtherCastHasOwnLimit("<p>You can cast Gloom from it. It can be used to cast this spell three times, regaining all expended uses daily at dusk.</p><p>You can cast Glow from it.</p>", "Glow")).toBe(true);
    expect(DDBItem.descriptionOtherCastHasOwnLimit("<p>You can cast the following spells from it:</p><li>Glow</li><p>Once you use it to cast a spell, you can't cast that spell again until the next dawn.</p>", "Glow")).toBe(false);
  });
});

describe("DDBItem.optionalAttunementSections", () => {
  it("splits the heading and its OA properties from the rest of the text", () => {
    const html = "<p>The widget hums.</p>"
      + "<p><strong>Optional Attunement.</strong> If you attune to it, it gains the Glow property.</p>"
      + "<p><strong>OA: Glow.</strong> As an action, you can cast glow from it.</p>"
      + "<p>In addition, while attuned, it sheds light.</p>"
      + "<p><strong>Gloom.</strong> You can cast gloom from it.</p>";
    const sections = DDBItem.optionalAttunementSections(html);
    expect(sections?.attuned).toEqual([
      "Optional Attunement. If you attune to it, it gains the Glow property.",
      "OA: Glow. As an action, you can cast glow from it.",
      "In addition, while attuned, it sheds light.",
    ]);
    expect(sections?.other).toEqual(["The widget hums.", "Gloom. You can cast gloom from it."]);
  });

  it("is null without the heading", () => {
    expect(DDBItem.optionalAttunementSections("<p>Requires attunement. You can cast glow from it.</p>")).toBeNull();
  });
});

describe("DDBItem.descriptionSpellOwnLimit", () => {
  it("reads a limit in the next cell of the spell's table row", () => {
    const html = "<table><tr><td>Haste</td><td>Once used, it can't be used again until the next dawn.</td></tr></table>";
    expect(DDBItem.descriptionSpellOwnLimit(html, "Haste")).toBe("dawn");
  });

  it("reads a following-dawn limit and a cast that never returns", () => {
    expect(DDBItem.descriptionSpellOwnLimit("<p>You can cast glow once from it. Once you've cast it this way, you can't do so again until the following dawn.</p>", "Glow")).toBe("dawn");
    const html = "<p>You can cast either the glow or gloom spell from the widget. Once the widget has been used to cast a spell in this way, it can't be used to cast that spell again.</p>";
    expect(DDBItem.descriptionSpellOwnLimit(html, "Glow")).toBe("never");
    expect(DDBItem.descriptionSpellOwnLimit("<p>You can cast glow from it. It can't be used to cast that spell again until the next dusk.</p>", "Glow")).toBe("dusk");
    expect(DDBItem.descriptionSpellOwnLimit("<p>You can cast glow from it. Once the widget has been used, it can't be used again until 10 days have passed.</p>", "Glow")).toBe("never");
    expect(DDBItem.descriptionSpellOwnLimit("<p>You can cast glow from it. It can't do so again until 1d3 days have passed.</p>", "Glow")).toBe("never");
    // a days limit after an event, or before the sentence casting the spell, is not the cast's own
    expect(DDBItem.descriptionSpellOwnLimit("<p>You can cast glow from it. When the glow fades, this property can't be used again until 2 days have passed.</p>", "Glow")).toBeNull();
    expect(DDBItem.descriptionSpellOwnLimit("<p>It becomes a lamp for 12 hours. Once it has been used, it can't be used again until 2 days have passed. While a lamp, it lets you cast glow.</p>", "Glow")).toBeNull();
    // a limit only after a bad roll leaves the cast free
    expect(DDBItem.descriptionSpellOwnLimit("<p>You can cast glow from it. Then roll a d6. On a 1-2, you can't activate this property again until the following dawn.</p>", "Glow")).toBeNull();
  });

  it("reads once per day in the sentence naming the spell, under any of its spellings", () => {
    expect(DDBItem.descriptionSpellOwnLimit("<p>The sword can cast the haste spell on you once per day.</p>", "Haste")).toBe("day");
    const html = "<p>You can cast the light cantrip at will. You can cast colour spray once per day.</p>";
    expect(DDBItem.descriptionSpellOwnLimit(html, "Color Spray")).toBe("day");
    expect(DDBItem.descriptionSpellOwnLimit(html, "Light")).toBeNull();
  });

  it("reads no own limit from a daily sentence naming another of the item's spells", () => {
    const html = "<p>You can cast blur or misty step once per day.</p>";
    expect(DDBItem.descriptionSpellOwnLimit(html, "Blur", ["Misty Step (Item)"])).toBeNull();
    expect(DDBItem.descriptionSpellOwnLimit(html, "Misty Step", ["Blur (Legacy) (Item)"])).toBeNull();
    expect(DDBItem.descriptionSpellOwnLimit(html, "Blur", ["Shield (Item)"])).toBe("day");
  });

  it("reads each spell's own daily limit from \"each once per day\"", () => {
    const html = "<p>You can cast blur or misty step, each once per day.</p>";
    expect(DDBItem.descriptionSpellOwnLimit(html, "Blur", ["Misty Step (Item)"])).toBe("day");
  });
});

describe("DDBItem.perSpellResetPeriod", () => {
  it.each([
    ["<p>Once you use the sword to cast a spell, you can't cast that spell again from it until the next dawn.</p>", "dawn"],
    ["<p>You can't cast this spell again in this way until the next dawn.</p>", "dawn"],
    ["<p>Once the ring has been used to cast this spell, it can't be used to cast it again until the next dusk.</p>", "dusk"],
    ["<p>The property can't be used this way again until the next dawn.</p>", "dawn"],
    ["<p>The wand regains 1d6 + 1 expended charges daily at dawn.</p>", null],
  ])("reads %s", (description, expected) => {
    expect(DDBItem.perSpellResetPeriod(description)).toBe(expected);
  });
});

describe("DDBItem.getMagicItemResetType", () => {
  it("detects dawn reset from 'expended charges daily at dawn'", () => {
    expect(DDBItem.getMagicItemResetType("The staff regains expended charges daily at dawn.")).toBe("dawn");
  });

  it("detects dusk reset from 'expended charges each day at dusk'", () => {
    expect(DDBItem.getMagicItemResetType("It regains expended charges each day at dusk.")).toBe("dusk");
  });

  it("maps sunset to dusk", () => {
    expect(DDBItem.getMagicItemResetType("The item regains expended charges each day at sunset.")).toBe("dusk");
  });

  it.each([
    ["The dice have 6 charges and regain 1d6 charges daily at dawn.", "dawn"],
    ["The rings have 5 charges, and regain 1 expended charge every day at dawn.", "dawn"],
    ["This item has 3 charges and regains 1d3 charges each night at dusk.", "dusk"],
    ["The necklace has 3 charges. It regains 1d3 charges nightly, at dusk.", "dusk"],
    ["The ring has 3 charges, and regains all charges at dawn.", "dawn"],
  ])("detects a plural regain or 'every day' in %s", (description, expected) => {
    expect(DDBItem.getMagicItemResetType(description)).toBe(expected);
  });

  it.each([
    ["This property can't be used this way again until the next dawn.", "dawn"],
    ["Once this property is used, it can't be used again until the next dusk.", "dusk"],
    ["Once this property is used, it can’t be used again until the next dawn.", "dawn"],
  ])("detects prose reset in %s", (description, expected) => {
    expect(DDBItem.getMagicItemResetType(description)).toBe(expected);
  });

  it("detects long rest", () => {
    expect(DDBItem.getMagicItemResetType("You can't use this feature again until you finish a long rest.")).toBe("lr");
  });

  it("detects short or long rest as 'sr'", () => {
    expect(DDBItem.getMagicItemResetType("You can't use it again until you finish a short or long rest.")).toBe("sr");
  });

  it("reads the capitalised 2024 rest wording", () => {
    expect(DDBItem.getMagicItemResetType("It can't be used this way again until you finish a Short or Long Rest.")).toBe("sr");
    expect(DDBItem.getMagicItemResetType("It can't be used this way again until you finish a Short Rest.")).toBe("sr");
    expect(DDBItem.getMagicItemResetType("It can't be used this way again until you finish a Long Rest.")).toBe("lr");
  });

  it("returns null when no reset pattern found", () => {
    expect(DDBItem.getMagicItemResetType("A simple magical trinket.")).toBeNull();
  });

  it.each([
    ["The horn regains 1d6 charges each day at dawn.", "dawn"],
    ["The rod regains 1 expended charge daily at dawn.", "dawn"],
    ["The teeth regain all expended charges at dawn.", "dawn"],
    ["Once used, it can't be used to cast this spell again until the next dawn.", "dawn"],
    ["Once used, it can’t be used to cast it again until the next dusk.", "dusk"],
    ["Once the charm has worked, it can't do so again until the next dawn.", "dawn"],
    ["You can't use this property again until you finish a&nbsp;<span class=\"No-Break\">long rest.</span>", "lr"],
  ])("reads the wider charge and reset wording: %s", (description, expected) => {
    expect(DDBItem.getMagicItemResetType(description)).toBe(expected);
  });
});

// =============================================================================
// _getCompendiumUses - muncher-side charge parsing. Stage-aware resolution lives
// in Vestige (see tests/parser/item/Vestige.test.ts); these pin the dispatch and
// the unstaged behaviour around it.
// =============================================================================
describe("DDBItem.prototype._getCompendiumUses", () => {
  function makeUsesMock(originalName: string, description: string, isMuncher = true) {
    const mock = Object.create(DDBItem.prototype);
    mock.isMuncher = isMuncher;
    mock.originalName = originalName;
    mock.ddbName = originalName;
    mock.ddbDefinition = { description };
    mock.ddbItem = { definition: mock.ddbDefinition };
    mock.actionData = {};
    return mock;
  }

  // the stage is read from DDB's name, so a renamed vestige keeps its stage
  it("reads the stage from DDB's name on a renamed vestige", () => {
    const mock = makeUsesMock("Jewel of Three Prayers (Awakened)", JEWEL_OF_THREE_PRAYERS);
    mock.originalName = "Grandmother's Jewel";
    expect(mock._getCompendiumUses().max).toBe("5");
  });

  it("returns the named stage's charges and marks the activity as consuming one", () => {
    const mock = makeUsesMock("Jewel of Three Prayers (Awakened)", JEWEL_OF_THREE_PRAYERS);
    expect(mock._getCompendiumUses()).toEqual({
      max: "5",
      spent: 0,
      recovery: [{ period: "dawn", type: "recoverAll", formula: "" }],
    });
    expect(mock.actionData.consumptionValue).toBe(1);
  });

  it("never consults the stage on the character path", () => {
    const mock = makeUsesMock("Jewel of Three Prayers (Awakened)", JEWEL_OF_THREE_PRAYERS, false);
    expect(mock._getCompendiumUses()).toEqual({ spent: 0, max: null, recovery: [] });
    expect(mock.actionData.consumptionValue).toBeUndefined();
  });

  it("leaves an ordinary charged item untouched", () => {
    const description = "<p>The wand has 7 charges. It regains 1d6 + 1 expended charges daily at dawn.</p>";
    const mock = makeUsesMock("Wand of Magic Missiles", description);
    expect(mock._getCompendiumUses()).toEqual({
      max: "7",
      spent: 0,
      recovery: [{ period: "dawn", type: "formula", formula: "1d6 + 1" }],
    });
  });

  it("gives a once-per-reset property one use when the text names no charges", () => {
    const description = "<p>While this pearl is on your person, you can take a Magic action to regain one expended spell slot of level 3 or lower. Once you use the pearl, it can’t be used again until the next dawn.</p>";
    const mock = makeUsesMock("Pearl of Power", description);
    expect(mock._getCompendiumUses()).toEqual({
      max: "1",
      spent: 0,
      recovery: [{ period: "dawn", type: "recoverAll", formula: "" }],
    });
    expect(mock.actionData.consumptionValue).toBe(1);
  });

  it("does not turn a running-total limit into a single use", () => {
    const description = "<p>When you’ve used the boots’ property for a total of 10 minutes, the magic ceases to function for you until you finish a Long Rest.</p>";
    const mock = makeUsesMock("Boots of Speed", description);
    expect(mock._getCompendiumUses()).toEqual({ spent: null, max: null, recovery: [] });
  });

  it.each([
    ["<p>The cloak can hold up to 3 charges.</p>", "3"],
    ["<p>You can expend 1 of its 10 charges to cast a spell.</p>", "10"],
    ["<p>The bow can have up to 4 charges.</p>", "4"],
  ])("reads the charge count from %s", (description, max) => {
    const mock = makeUsesMock("Test Item", description);
    expect(mock._getCompendiumUses().max).toBe(max);
  });

  it("reads a spelled-out use count", () => {
    const mock = makeUsesMock("Test Chime", "<p>The chime can be used ten times.</p>");
    expect(mock._getCompendiumUses()).toEqual({ max: "10", spent: 0, recovery: [] });
  });

  it("falls back to DDB's limitedUse when the text names no charges", () => {
    const mock = makeUsesMock("Test Chime", "<p>Striking the chime opens one lock within 120 feet.</p>");
    mock.ddbItem.limitedUse = { maxUses: 10, resetType: "Other", resetTypeDescription: "" };
    expect(mock._getCompendiumUses()).toEqual({ max: "10", spent: 0, recovery: [] });
  });

  it("takes the reset from DDB's limitedUse when the text gives only the count", () => {
    const mock = makeUsesMock("Test Boots", "<p>The boots have 4 charges.</p>");
    mock.ddbItem.limitedUse = { maxUses: 4, resetType: "Dawn", resetTypeDescription: "" };
    expect(mock._getCompendiumUses()).toEqual({
      max: "4",
      spent: 0,
      recovery: [{ period: "dawn", type: "recoverAll", formula: "" }],
    });
  });

  it("recovers a single use whole even when the text carries other dice", () => {
    const description = "<p>You regain 4d4 + 4 Hit Points. Once used, it can't do so again until the next dawn.</p>";
    const mock = makeUsesMock("Test Amulet", description);
    expect(mock._getCompendiumUses()).toEqual({
      max: "1",
      spent: 0,
      recovery: [{ period: "dawn", type: "recoverAll", formula: "" }],
    });
  });

  it("falls back to the default max for a staged item with no charges", () => {
    const mock = makeUsesMock("Blade of Broken Mirrors (Exalted)", NO_CHARGE_VESTIGE);
    expect(mock._getCompendiumUses("1")).toEqual({ spent: null, max: "1", recovery: [] });
  });
});

// =============================================================================
// isFirearm - DDB's Firearm property (id 33) says the ability modifier is not
// added to damage, so these weapons carry their damage on the activity
// =============================================================================
describe("DDBItem.prototype.isFirearm", () => {
  function makeWeaponMock({
    properties = [] as { name: string }[],
    parsingType = "weapon" as string | null,
  } = {}) {
    const mock = Object.create(DDBItem.prototype);
    mock.ddbDefinition = { properties };
    mock.parsingType = parsingType;
    return mock;
  }

  const FIREARM = [{ name: "Firearm" }, { name: "Ammunition" }, { name: "Reload" }];
  // the WotC firearms, which carry no Firearm property and keep their modifier
  const WOTC_FIREARM = [{ name: "Ammunition (Firearms)" }, { name: "Range" }, { name: "Loading" }];

  it("matches a weapon with the Firearm property", () => {
    expect(makeWeaponMock({ properties: FIREARM }).isFirearm).toBe(true);
  });

  it("does not match Ammunition (Firearms) weapons such as the Pistol and Musket", () => {
    expect(makeWeaponMock({ properties: WOTC_FIREARM }).isFirearm).toBe(false);
  });

  it("is false for a weapon with no properties", () => {
    expect(makeWeaponMock().isFirearm).toBe(false);
    expect(makeWeaponMock({ properties: undefined as any }).isFirearm).toBe(false);
  });

  it.each(["ammunition", "staff", "consumable", null])("is false for parsing type %s", (parsingType) => {
    expect(makeWeaponMock({ properties: FIREARM, parsingType }).isFirearm).toBe(false);
  });
});

// =============================================================================
// hasOverkillRangedDamage - Overkill's other half, an extra 1d8 for a Ranged
// weapon that already adds the ability modifier
// =============================================================================
describe("DDBItem.prototype.hasOverkillRangedDamage", () => {
  const originalSettings = game.settings.settings;

  beforeEach(() => {
    foundry.utils.setProperty(game, "settings.settings", new Map([["mage-hand-press-core.gunslinger", {}]]));
  });

  afterEach(() => {
    foundry.utils.setProperty(game, "settings.settings", originalSettings);
  });

  // DDB attackType: 1 melee, 2 ranged
  function makeWeaponMock({
    properties = [] as { name: string }[],
    classFeatures = ["overkill"] as string[],
    attackType = 2 as number | null,
    parsingType = "weapon" as string | null,
  } = {}) {
    const mock = Object.create(DDBItem.prototype);
    mock.ddbDefinition = { properties, attackType };
    mock.flags = { classFeatures };
    mock.parsingType = parsingType;
    return mock;
  }

  const FIREARM = [{ name: "Firearm" }, { name: "Ammunition" }, { name: "Reload" }];

  // Longbow, Shortbow, Sling and the Dart, which DDB types as ranged despite
  // being thrown, because it is a Simple Ranged Weapon
  it("applies to a ranged weapon", () => {
    expect(makeWeaponMock().hasOverkillRangedDamage).toBe(true);
  });

  it.each([
    [true, true, false],
    [true, false, true],
    [false, true, true],
    [false, false, true],
  ])("handles MHP active=%s and automation=%s without duplicating its die", (active, mankillerOverkill, expected) => {
    setMockModules({ "mage-hand-press-core": { active } });
    setMockSettings({ gunslinger: { mankillerOverkill } }, "mage-hand-press-core");
    expect(makeWeaponMock().hasOverkillRangedDamage).toBe(expected);
    expect(makeWeaponMock({ properties: FIREARM }).hasOverkillRangedDamage).toBe(false);
    expect(makeWeaponMock({ attackType: 1 }).hasOverkillRangedDamage).toBe(false);
  });

  it("keeps importer automation when MHP has no registered Gunslinger settings", () => {
    setMockModules({ "mage-hand-press-core": { active: true } });
    foundry.utils.setProperty(game, "settings.settings", new Map());
    expect(makeWeaponMock().hasOverkillRangedDamage).toBe(true);
  });

  it("does not apply without the feature", () => {
    expect(makeWeaponMock({ classFeatures: [] }).hasOverkillRangedDamage).toBe(false);
    expect(makeWeaponMock({ classFeatures: ["pactWeapon"] }).hasOverkillRangedDamage).toBe(false);
  });

  // Dagger, Handaxe, Javelin: melee weapons that can be thrown, not Ranged weapons
  it("does not apply to a melee or thrown melee weapon", () => {
    expect(makeWeaponMock({ attackType: 1 }).hasOverkillRangedDamage).toBe(false);
    expect(makeWeaponMock({ attackType: null }).hasOverkillRangedDamage).toBe(false);
  });

  // firearms take the ability modifier instead, never both
  it("does not apply to a firearm", () => {
    expect(makeWeaponMock({ properties: FIREARM }).hasOverkillRangedDamage).toBe(false);
  });

  it.each(["ammunition", "staff", "consumable", null])("is false for parsing type %s", (parsingType) => {
    expect(makeWeaponMock({ parsingType }).hasOverkillRangedDamage).toBe(false);
  });
});

// =============================================================================
// hasOverkill - the Gunslinger level 11 feature, the Firearm property's
// "unless otherwise stated"
// =============================================================================
describe("DDBItem.hasOverkill", () => {
  const overkill = { definition: { name: "Overkill", requiredLevel: 11 } };
  const trickShot = { definition: { name: "Trick Shot", requiredLevel: 3 } };

  function makeClass({ name = "Gunslinger", level = 11, classFeatures = [overkill] } = {}) {
    return { definition: { name }, level, classFeatures } as any;
  }

  it("detects the feature on a Gunslinger at the required level", () => {
    expect(DDBItem.hasOverkill([makeClass()])).toBe(true);
    expect(DDBItem.hasOverkill([makeClass({ level: 20 })])).toBe(true);
  });

  // DDB lists every class feature regardless of the character's level
  it("does not detect it below the required level", () => {
    expect(DDBItem.hasOverkill([makeClass({ level: 10 })])).toBe(false);
    expect(DDBItem.hasOverkill([makeClass({ level: 1 })])).toBe(false);
  });

  it("ignores an Overkill feature on another class", () => {
    expect(DDBItem.hasOverkill([makeClass({ name: "Blood Hunter", level: 20 })])).toBe(false);
  });

  it("finds it on a multiclassed Gunslinger", () => {
    const classes = [makeClass({ name: "Fighter", level: 3, classFeatures: [] }), makeClass({ level: 12 })];
    expect(DDBItem.hasOverkill(classes)).toBe(true);
  });

  it("is false without the feature", () => {
    expect(DDBItem.hasOverkill([makeClass({ classFeatures: [trickShot] })])).toBe(false);
  });

  // the muncher builds a mock character with no classes
  it("is false for an empty or missing class list", () => {
    expect(DDBItem.hasOverkill([])).toBe(false);
    expect(DDBItem.hasOverkill(null)).toBe(false);
    expect(DDBItem.hasOverkill(undefined)).toBe(false);
  });
});

// =============================================================================
// getCriticalShotThreshold - the Gunslinger level 2 feature, whose levelScale
// DDB resolves to the threshold for the character's level
// =============================================================================
describe("DDBItem.getCriticalShotThreshold", () => {
  function criticalShot(fixedValue: number | null) {
    return {
      definition: { name: "Critical Shot", requiredLevel: 2 },
      levelScale: fixedValue === null ? null : { level: 2, fixedValue },
    };
  }

  function makeClass({
    name = "Gunslinger",
    level = 2,
    classFeatures = [criticalShot(19)] as any[],
  } = {}) {
    return { definition: { name }, level, classFeatures } as any;
  }

  // 19 at level 2, 18 at 9, 17 at 17, as DDB ships them
  it.each([[2, 19], [9, 18], [17, 17], [20, 17]])("returns the level %i threshold %i", (level, fixed) => {
    expect(DDBItem.getCriticalShotThreshold([makeClass({ level, classFeatures: [criticalShot(fixed)] })]))
      .toBe(fixed);
  });

  it("returns null below the required level", () => {
    expect(DDBItem.getCriticalShotThreshold([makeClass({ level: 1 })])).toBeNull();
  });

  it("ignores a Critical Shot feature on another class", () => {
    expect(DDBItem.getCriticalShotThreshold([makeClass({ name: "Fighter", level: 20 })])).toBeNull();
  });

  it("finds it on a multiclassed Gunslinger", () => {
    const classes = [makeClass({ name: "Fighter", level: 3, classFeatures: [] }), makeClass({ level: 9 })];
    expect(DDBItem.getCriticalShotThreshold(classes)).toBe(19);
  });

  it("returns null without the feature or a scale value", () => {
    expect(DDBItem.getCriticalShotThreshold([makeClass({ classFeatures: [] })])).toBeNull();
    expect(DDBItem.getCriticalShotThreshold([makeClass({ classFeatures: [criticalShot(null)] })])).toBeNull();
  });

  // the muncher builds a mock character with no classes
  it("returns null for an empty or missing class list", () => {
    expect(DDBItem.getCriticalShotThreshold([])).toBeNull();
    expect(DDBItem.getCriticalShotThreshold(null)).toBeNull();
    expect(DDBItem.getCriticalShotThreshold(undefined)).toBeNull();
  });
});

// =============================================================================
// rangedCriticalThreshold - Critical Shot applied to a weapon, unless ac5e is
// installed and its own effect is doing the job
// =============================================================================
describe("DDBItem.prototype.rangedCriticalThreshold", () => {
  const criticalShot = {
    definition: { name: "Critical Shot", requiredLevel: 2 },
    levelScale: { level: 9, fixedValue: 18 },
  };

  function makeWeaponMock({
    attackType = 2 as number | null,
    parsingType = "weapon" as string | null,
    classes = [{ definition: { name: "Gunslinger" }, level: 9, classFeatures: [criticalShot] }] as any[],
  } = {}) {
    const mock = Object.create(DDBItem.prototype);
    mock.ddbDefinition = { attackType };
    mock.parsingType = parsingType;
    mock.ddbData = { character: { classes } };
    return mock;
  }

  // SystemHelpers.effectModules() early-returns this cache, so setting it is
  // the only way to fake an install without stubbing game.modules
  function setAc5eInstalled(installed: boolean) {
    foundry.utils.setProperty(
      CONFIG,
      "DDBI.EFFECT_CONFIG.MODULES.installedModules",
      installed ? { ac5eInstalled: true } : null,
    );
  }

  afterEach(() => {
    setAc5eInstalled(false);
  });

  it("applies to a ranged weapon", () => {
    expect(makeWeaponMock().rangedCriticalThreshold).toBe(18);
  });

  // unlike Overkill's 1d8, firearms are Ranged weapons and do crit-expand
  it("applies to a firearm", () => {
    const mock = makeWeaponMock();
    mock.ddbDefinition.properties = [{ name: "Firearm" }];
    expect(mock.rangedCriticalThreshold).toBe(18);
  });

  // Dagger, Handaxe, Javelin
  it("does not apply to a melee or thrown melee weapon", () => {
    expect(makeWeaponMock({ attackType: 1 }).rangedCriticalThreshold).toBeNull();
    expect(makeWeaponMock({ attackType: null }).rangedCriticalThreshold).toBeNull();
  });

  it("does not apply without the feature", () => {
    expect(makeWeaponMock({ classes: [] }).rangedCriticalThreshold).toBeNull();
  });

  // the enricher's ac5eOnly effect owns this when the module is present
  it("stands down when ac5e is installed", () => {
    setAc5eInstalled(true);
    expect(makeWeaponMock().rangedCriticalThreshold).toBeNull();
  });

  it.each(["ammunition", "staff", "consumable", null])("is null for parsing type %s", (parsingType) => {
    expect(makeWeaponMock({ parsingType }).rangedCriticalThreshold).toBeNull();
  });
});

// =============================================================================
// parsePerSpellMagicItem - per-spell charge detection
// =============================================================================
describe("DDBItem.prototype.parsePerSpellMagicItem", () => {
  function makeItemMock(description: string) {
    const mock = Object.create(DDBItem.prototype);
    mock.ddbDefinition = { description };
    return mock;
  }

  it("detects 'each once per' as per-spell with 1 charge", () => {
    const mock = makeItemMock("");
    const result = mock.parsePerSpellMagicItem("each once per day");
    expect(result.isPerSpell).toBe(true);
    expect(result.charges).toBe(1);
  });

  it("detects 'each twice per' as per-spell with 2 charges", () => {
    const mock = makeItemMock("");
    const result = mock.parsePerSpellMagicItem("each twice per day");
    expect(result.isPerSpell).toBe(true);
    expect(result.charges).toBe(2);
  });

  it.each([
    "This property can't be used this way again until the next dawn.",
    "Once this property is used, it can't be used again until the next dusk.",
    "Once this property is used, it can’t be used again until the next dawn.",
  ])("falls back to per-spell wording in the item description: %s", (description) => {
    const mock = makeItemMock(description);
    const result = mock.parsePerSpellMagicItem("");
    expect(result.isPerSpell).toBe(true);
    expect(result.charges).toBe(1);
  });

  it("returns not per-spell when no pattern matches", () => {
    const mock = makeItemMock("A wand that shoots fire.");
    const result = mock.parsePerSpellMagicItem("");
    expect(result.isPerSpell).toBe(false);
    expect(result.charges).toBeNull();
  });

  it.each([
    "This property can’t be used to cast that spell again until the next dawn.",
    "Once this property is used, it can't be used again until the next dusk.",
    "Once this property is used, it can’t be used again until the next dawn.",
    "Once used, the rod can't be used to cast this spell again until the next dawn.",
    "Once used, the idol can't be used to cast it again until the next dawn.",
  ])("detects per-spell wording in useDescription: %s", (useDescription) => {
    const mock = makeItemMock("");
    const result = mock.parsePerSpellMagicItem(useDescription);
    expect(result.isPerSpell).toBe(true);
    expect(result.charges).toBe(1);
  });
});

// =============================================================================
// parseSaveFromDescription - save.ability may only ever hold 5e ability keys.
// The wildcard capture this replaced produced "dc " from "DC 15 Dexterity", and
// its lazy match paired DCs with abilities from unrelated sentences.
// =============================================================================
describe("DDBItem.parseSaveFromDescription", () => {
  it.each([
    // the common phrasing, which used to yield ["dc ", "dex"]
    ["must succeed on a DC 15 Dexterity saving throw or take 5d4 force damage", ["dex"], "15", ""],
    ["must make a DC 15 Dexterity saving throw", ["dex"], "15", ""],
    ["must succeed on an Intelligence saving throw against your spell save DC", ["int"], "", "spellcasting"],
    // save.ability is a choice list, so both halves of an either/or belong in it
    ["must make a DC 16 Strength or Dexterity saving throw", ["str", "dex"], "16", ""],
    // DDB text is not reliably capitalised
    ["must succeed on a DC 12 wisdom saving throw", ["wis"], "12", ""],
    // DDB writes the roll both ways; Muscle Graft uses the "save" shorthand
    ["you must succeed on a DC 15 Constitution save", ["con"], "15", ""],
    ["each creature makes a DC 10 Charisma save", ["cha"], "10", ""],
  ])("reads %s", (description, ability, formula, calculation) => {
    expect(DDBItem.parseSaveFromDescription(description)).toEqual({
      ability,
      dc: { formula, calculation },
    });
  });

  it.each([
    // an ability check, which the lazy wildcard used to reach past into a later save
    ["A DC 24 Dexterity (Acrobatics) check ends the effect. It must make a saving throw."],
    // "death" and "saving" are not abilities; these produced "dea" and "sav"
    ["must succeed on a death saving throw"],
    ["must make a DC 13 saving throw of your choice"],
    // a bare parenthesised DC names no ability at all
    ["you can cast one of the following spells (save DC 18)"],
    ["A perfectly ordinary hat."],
  ])("finds no save in %s", (description) => {
    expect(DDBItem.parseSaveFromDescription(description)).toBeNull();
  });

  it("never emits an ability outside the six", () => {
    const abilities = ["str", "dex", "con", "int", "wis", "cha"];
    for (const description of [
      "must succeed on a DC 15 Dexterity saving throw",
      "must make a DC 16 Strength or Dexterity saving throw",
      "must succeed on a Charisma saving throw against your spell save DC",
    ]) {
      const save = DDBItem.parseSaveFromDescription(description);
      expect(save?.ability?.every((ability) => abilities.includes(ability))).toBe(true);
    }
  });

  it("pairs the ability with the DC from its own sentence when an item has two saves", () => {
    // Banjo of Ol' Jericho Sticks: a Wisdom save with a formula DC, and a
    // separate DC 19 Charisma save on another property
    const save = DDBItem.parseSaveFromDescription(
      "The target must succeed on a Wisdom saving throw (DC = 16 + the banjo's bonus) or have the Charmed condition."
      + " Birdcage. You can force a creature you have Charmed to make a DC 19 Charisma saving throw.",
    );
    expect(save).toEqual({ ability: ["cha"], dc: { formula: "19", calculation: "" } });
  });

  it.each([
    ["The target must succeed on a Dexterity saving throw (DC 10 plus your Proficiency Bonus) or be grappled.",
      ["dex"], "10 + @prof", ""],
    ["The target must succeed on a Strength saving throw (DC equals 8 plus your Strength modifier and your Proficiency Bonus) or fall prone.",
      ["str"], "", "str"],
    ["the creature must succeed on a Strength saving throw (DC equals 8 + your proficiency bonus + your Strength modifier) or fall prone.",
      ["str"], "", "str"],
    ["the target must succeed on a Constitution saving throw (DC 8 plus your Dexterity modifier and Proficiency Bonus) or be stunned.",
      ["con"], "", "dex"],
  ])("reads a prose DC from %s", (description, ability, formula, calculation) => {
    expect(DDBItem.parseSaveFromDescription(description)).toEqual({ ability, dc: { formula, calculation } });
  });

  it.each([
    // a term the parser cannot resolve follows the proficiency bonus
    ["Creatures in the area must succeed on a Dexterity saving throw. The DC for the save is equal to 8 plus your Proficiency Bonus and the modifier used for the attack."],
    // an item-bonus DC would roll "16 + " on an item with no bonus
    ["The target must succeed on a Wisdom saving throw (DC = 16 + the wand's bonus) or be frightened."],
  ])("leaves the DC blank for %s", (description) => {
    expect(DDBItem.parseSaveFromDescription(description)?.dc).toEqual({ formula: "", calculation: "" });
  });
});

describe("DDBItem.parseItemBonusSaveDC", () => {
  it.each([
    ["must succeed on a Wisdom saving throw (DC = 16 + the wand’s bonus) or be frightened.", 16],
    ["must succeed on a Charisma saving throw (DC = 15 + the rusty axe's bonus).", 15],
    ["must succeed on a DC 15 Charisma saving throw.", null],
    ["The DC equals 8 plus your Proficiency Bonus.", null],
  ])("reads %s", (description, expected) => {
    expect(DDBItem.parseItemBonusSaveDC(description)).toBe(expected);
  });
});

describe("DDBItem.scrollSpellLevel", () => {
  it.each([
    ["Spell Scroll (Level 3)", 3],
    ["Spell Scroll (Level 9)", 9],
    ["Spell Scroll (1st Level)", 1],
    ["Spell Scroll (2nd Level)", 2],
    ["Spell Scroll (3rd Level)", 3],
    ["Spell Scroll (7th Level)", 7],
    ["Spell Scroll (Cantrip)", 0],
    ["Spell Scroll (0 - Cantrip)", 0],
  ])("reads %s as level %d", (name, level) => {
    expect(DDBItem.scrollSpellLevel(name)).toBe(level);
  });

  it.each(["Spell Scroll", "Spell Scroll of Fireball", "Spell Scroll: Shield", "Scroll of Protection"])(
    "leaves %s without a level",
    (name) => {
      expect(DDBItem.scrollSpellLevel(name)).toBeNull();
    },
  );
});

describe("DDBItem.tattooSpellLevel", () => {
  it.each([
    ["Spellwrought Tattoo, 1st level", 1],
    ["Spellwrought Tattoo, 3rd level", 3],
    ["Spellwrought Tattoo, 5th level", 5],
    ["Spellwrought Tattoo, Cantrip", 0],
  ])("reads %s as level %d", (name, level) => {
    expect(DDBItem.tattooSpellLevel(name)).toBe(level);
  });

  it.each(["Spellwrought Tattoo", "Fireball Tattoo", "Spell Scroll (Level 5)"])("leaves %s without a level", (name) => {
    expect(DDBItem.tattooSpellLevel(name)).toBeNull();
  });
});

describe("DDBItem.spellLevelAnnotation", () => {
  it.each([
    ["Spell Scroll of Fireball (Level 5)", 5],
    ["Fireball Scroll (4th Level)", 4],
    ["Spellwrought Tattoo: Shield (1st)", 1],
    ["Spell Scroll (Cantrip): Fire Bolt", 0],
  ])("reads %s as level %d", (name, level) => {
    expect(DDBItem.spellLevelAnnotation(name)).toBe(level);
  });

  it("leaves a name without a level alone", () => {
    expect(DDBItem.spellLevelAnnotation("Spell Scroll of Fireball")).toBeNull();
  });
});

// Generic DDB carriers (scrolls, Spellwrought Tattoo, Enspelled items, Spell Gems) ship without a
// spell; a character names it by renaming the item.
describe("DDBItem spell carriers", () => {
  const index = [
    { name: "Fireball", uuid: "fireball24", flags: { ddbimporter: { originalName: "Fireball" } }, system: { level: 3, source: { rules: "2024" } } },
    { name: "Fireball (Legacy)", uuid: "fireball14", flags: { ddbimporter: { originalName: "Fireball" } }, system: { level: 3, source: { rules: "2014" } } },
    { name: "Shield", uuid: "shield24", flags: { ddbimporter: { originalName: "Shield" } }, system: { level: 1, source: { rules: "2024" } } },
    { name: "Wall of Fire", uuid: "wallOfFire24", flags: { ddbimporter: { originalName: "Wall of Fire" } }, system: { level: 4, source: { rules: "2024" } } },
    { name: "Protection from Evil and Good", uuid: "pfeg24", flags: { ddbimporter: { originalName: "Protection from Evil and Good" } }, system: { level: 1, source: { rules: "2024" } } },
    { name: "Bigby's Hand", uuid: "bigby24", flags: { ddbimporter: { originalName: "Bigby's Hand" } }, system: { level: 5, source: { rules: "2024" } } },
    { name: "Mirror Image", uuid: "mirrorImage24", flags: { ddbimporter: { originalName: "Mirror Image" } }, system: { level: 2, source: { rules: "2024" } } },
    { name: "Sleep", uuid: "sleep24", flags: { ddbimporter: { originalName: "Sleep" } }, system: { level: 1, source: { rules: "2024" } } },
  ];
  const spellFor = (name: string, ddbName: string, item2024 = true) => {
    const carrier = DDBItem.spellCarrier(ddbName);
    if (!carrier) return "not a carrier";
    return DDBItem.carrierSpellEntry(index, DDBItem.carrierSpellCandidates(name, ddbName, carrier), item2024)?.uuid;
  };

  it.each([
    ["Spell Scroll of Fireball", "Spell Scroll (Level 3)", "fireball24"],
    ["Spell Scroll: Fireball", "Spell Scroll (Level 3)", "fireball24"],
    ["Spell Scroll (Fireball)", "Spell Scroll (Level 3)", "fireball24"],
    ["Scroll of Fireball", "Spell Scroll (Level 3)", "fireball24"],
    ["Fireball Scroll", "Spell Scroll (Level 3)", "fireball24"],
    ["Spell Scroll of Fireball (Level 5)", "Spell Scroll (Level 5)", "fireball24"],
    ["spell scroll of fireball", "Spell Scroll", "fireball24"],
    ["Spell Scroll of Protection from Evil and Good", "Spell Scroll (Level 1)", "pfeg24"],
    ["Spell Scroll of Bigby’s Hand", "Spell Scroll (Level 5)", "bigby24"],
    ["Spellwrought Tattoo: Shield", "Spellwrought Tattoo", "shield24"],
    ["Shield Tattoo", "Spellwrought Tattoo", "shield24"],
    ["Enspelled Longsword of Fireball", "Enspelled Longsword", "fireball24"],
    ["Enspelled Longsword (Wall of Fire)", "Enspelled Longsword", "wallOfFire24"],
    ["Longsword of Wall of Fire", "Enspelled Longsword", "wallOfFire24"],
    ["Enspelled Armor of Shield", "Enspelled Armor", "shield24"],
    // the item's own noun is a spell too, so the part after "of" must win over the longer one before
    ["Shield of Sleep", "Enspelled Armor", "sleep24"],
    ["Shield: Sleep", "Enspelled Armor", "sleep24"],
    // dropping the parentheses leaves the noun, which must not beat the spell inside them
    ["Shield (Mirror Image)", "Enspelled Armor", "mirrorImage24"],
    ["Shield (Mirror Image) (Level 3)", "Enspelled Armor", "mirrorImage24"],
    ["Spell Gem (Amber): Fireball", "Spell Gem (Amber)", "fireball24"],
  ])("%s (from %s) casts %s", (name, ddbName, uuid) => {
    expect(spellFor(name, ddbName)).toBe(uuid);
  });

  it.each([
    ["Spell Scroll (Level 3)", "Spell Scroll (Level 3)"],
    ["Spell Scroll", "Spell Scroll"],
    ["Enspelled Longsword", "Enspelled Longsword"],
    ["Spellwrought Tattoo", "Spellwrought Tattoo"],
    ["Spell Gem (Amber)", "Spell Gem (Amber)"],
    ["Bob's Lucky Scroll", "Spell Scroll (Level 1)"],
  ])("%s (from %s) casts nothing", (name, ddbName) => {
    expect(spellFor(name, ddbName)).toBeUndefined();
  });

  it("offers the part after a cut before the part ahead of it", () => {
    const carrier = DDBItem.spellCarrier("Enspelled Longsword")!;
    expect(DDBItem.carrierSpellCandidates("Longsword of Wall of Fire", "Enspelled Longsword", carrier))
      .toEqual(["Longsword of Wall of Fire", "Wall of Fire", "Fire", "Longsword of Wall", "Longsword"]);
  });

  it("offers nothing for an unrenamed carrier", () => {
    const carrier = DDBItem.spellCarrier("Enspelled Longsword")!;
    expect(DDBItem.carrierSpellCandidates("Enspelled Longsword", "Enspelled Longsword", carrier)).toEqual([]);
  });

  it("keeps a 2014 item on the 2014 printing", () => {
    expect(spellFor("Spell Scroll of Fireball", "Spell Scroll (3rd Level)", false)).toBe("fireball14");
  });

  it("waives every component for Enspelled items and Spell Gems, only material for scrolls and tattoos", () => {
    expect(DDBItem.spellCarrier("Enspelled Longsword")?.ignoredProperties).toEqual(["vocal", "somatic", "material"]);
    expect(DDBItem.spellCarrier("Spell Gem (Amber)")?.ignoredProperties).toEqual(["vocal", "somatic", "material"]);
    expect(DDBItem.spellCarrier("Spell Scroll (3rd Level)")?.ignoredProperties).toEqual(["material"]);
    expect(DDBItem.spellCarrier("Spellwrought Tattoo, 5th level")?.ignoredProperties).toEqual(["material"]);
  });

  it.each(["Scroll of Protection", "Spell Scroll of Fireball", "Potion of Healing", "Ring of Spell Storing", "Absorbing Tattoo"])(
    "recognises carriers by DDB's own name: %s",
    (ddbName) => {
      const expected = ddbName === "Spell Scroll of Fireball";
      expect(Boolean(DDBItem.spellCarrier(ddbName))).toBe(expected);
    },
  );

  const table = { 0: { dc: 13, bonus: 5 }, 3: { dc: 15, bonus: 7 }, 5: { dc: 17, bonus: 9 }, 7: { dc: 18, bonus: 10 }, 9: { dc: 19, bonus: 11 } };

  it.each([
    [0, 13, 5],
    [2, 13, 5],
    [3, 15, 7],
    [4, 15, 7],
    [6, 17, 9],
    [8, 18, 10],
    [9, 19, 11],
  ])("a level %d scroll casts at DC %d, +%d", (level, dc, bonus) => {
    const carrier = DDBItem.spellCarrier("Spell Scroll (Level 1)")!;
    expect(DDBItem.carrierSpellChallenge(level, "", carrier, table)).toEqual({ dc, bonus });
  });

  // a gem's spell disappears when cast and the gem casts it as an action; DDB gives gems no uses
  it("casts a Spell Gem's single stored spell as an action", () => {
    const gem = DDBItem.spellCarrier("Spell Gem (Amber)")!;
    expect(gem).toMatchObject({ activation: "action", singleUse: true });
    for (const ddbName of ["Spell Scroll (Level 3)", "Spellwrought Tattoo, 5th level", "Enspelled Longsword"]) {
      const carrier = DDBItem.spellCarrier(ddbName)!;
      expect(carrier.activation).toBeUndefined();
      expect(carrier.singleUse).toBeUndefined();
    }
  });

  it("reads a Spell Gem's printed DC and attack bonus", () => {
    const carrier = DDBItem.spellCarrier("Spell Gem (Amber)")!;
    const description = "<p>The amber spell gem is a very rare item and can store up to a 4th level spell. The stored spell's saving throw DC is 15 and has a +9 attack bonus.</p>";
    expect(DDBItem.carrierSpellChallenge(4, description, carrier, table)).toEqual({ dc: 15, bonus: 9 });
  });
});

describe("DDBItem.restrictionSave", () => {
  it.each([
    ["Backfire - DC 15 CON save", ["con"], "15"],
    ["Dex. Save: DC 16 with Disadvantage; Success: half damage", ["dex"], "16"],
    ["Line: 60 ft. long and 5 ft. wide Save DC: 15 Dex.", ["dex"], "15"],
    ["DC 15 Strength or Dexterity saving throw", ["str", "dex"], "15"],
    // "Construct" is not a Constitution save
    ["20 on the attack roll, not Construct; save for half", [], null],
  ])("reads %s", (restriction, abilities, dc) => {
    expect(DDBItem.restrictionSave(restriction)).toEqual({ abilities, dc });
  });

  it("recognises a restriction that names a save", () => {
    expect(DDBItem.RESTRICTION_NAMES_SAVE.test("Con. Save: DC 16: On fail, damage and paralyzed")).toBe(true);
    expect(DDBItem.RESTRICTION_NAMES_SAVE.test("When you hit a Giant")).toBe(false);
  });
});

// =============================================================================
// WIELDER_SAVE - saves the wielder makes get no rider activity against the target
// =============================================================================
describe("DDBItem.WIELDER_SAVE", () => {
  it.each([
    "When you use this property, you must succeed on a DC 13 Wisdom saving throw or be charmed by the blade.",
    "Each time you finish a Long Rest, you make a DC 15 Constitution saving throw.",
    "you can attempt a DC 12 Charisma saving throw to end the curse.",
    "If the blade isn't fed within 1 minute, its wielder makes a DC 15 Charisma saving throw.",
  ])("is the wielder's save in %s", (sentence) => {
    expect(DDBItem.WIELDER_SAVE.test(sentence)).toBe(true);
  });

  it.each([
    "Each enemy you can see within 30 feet of you must make a DC 18 Strength saving throw or be pushed.",
    "The target must succeed on a DC 15 Constitution saving throw or take 2d10 poison damage.",
    "A creature adjacent to you must make a DC 14 Dexterity saving throw.",
    "Each creature in the area other than you must make a DC 15 Dexterity saving throw.",
    "Each creature in the area excluding you must make a DC 13 Strength saving throw.",
  ])("is the target's save in %s", (sentence) => {
    expect(DDBItem.WIELDER_SAVE.test(sentence)).toBe(false);
  });
});

// =============================================================================
// greatWeaponFightingModifiers - the no-AC5e fallback for Great Weapon Fighting,
// baked onto the damage part because no dnd5e rule change can alter a die result
// =============================================================================
describe("DDBItem.prototype.greatWeaponFightingModifiers", () => {
  // DDB attackType: 1 melee, 2 ranged
  function makeWeaponMock({
    classFeatures = ["greatWeaponFighting2024"] as string[],
    attackType = 1 as number | null,
    parsingType = "weapon" as string | null,
  } = {}) {
    const mock = Object.create(DDBItem.prototype);
    mock.ddbDefinition = { properties: [], attackType };
    mock.flags = { classFeatures };
    mock.parsingType = parsingType;
    return mock;
  }

  let ac5eInstalled = false;
  beforeEach(() => {
    ac5eInstalled = false;
    vi.spyOn(SystemHelpers, "effectModules").mockImplementation(() => ({ ac5eInstalled }) as any);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("treats 1s and 2s as 3s for the 2024 feat", () => {
    expect(makeWeaponMock().greatWeaponFightingModifiers).toEqual(["min3"]);
  });

  it("rerolls 1s and 2s for the 2014 option", () => {
    expect(makeWeaponMock({ classFeatures: ["greatWeaponFighting"] }).greatWeaponFightingModifiers).toEqual(["r<=2"]);
  });

  it("stands down when AC5e applies the modifier at roll time", () => {
    ac5eInstalled = true;
    expect(makeWeaponMock().greatWeaponFightingModifiers).toEqual([]);
  });

  it("does not apply without the feature, to a ranged weapon, or to a non weapon", () => {
    expect(makeWeaponMock({ classFeatures: [] }).greatWeaponFightingModifiers).toEqual([]);
    expect(makeWeaponMock({ attackType: 2 }).greatWeaponFightingModifiers).toEqual([]);
    expect(makeWeaponMock({ parsingType: "staff" }).greatWeaponFightingModifiers).toEqual([]);
  });
});

describe("DDBItem.addDamageDieModifiers", () => {
  it("adds modifiers to a dice part without duplicating them", () => {
    const damage: I5eDamagePart = { number: 2, denomination: 6, bonus: "", modifiers: ["min3"] };
    DDBItem.addDamageDieModifiers(damage, ["min3"]);
    expect(damage.modifiers).toEqual(["min3"]);
  });

  it("leaves flat and custom formula parts alone", () => {
    const flat: I5eDamagePart = { number: null, denomination: 0, bonus: "5" };
    const custom: I5eDamagePart = { number: 1, denomination: 8, custom: { enabled: true, formula: "1d8 + 2" } };
    DDBItem.addDamageDieModifiers(flat, ["min3"]);
    DDBItem.addDamageDieModifiers(custom, ["min3"]);
    expect(flat.modifiers).toBeUndefined();
    expect(custom.modifiers).toBeUndefined();
  });
});

describe("DDBItem.ACTIVATION_WORDING", () => {
  const kind = (text: string) => {
    const groups = text.match(DDBItem.ACTIVATION_WORDING)?.groups;
    return groups?.bonus ? "bonus" : groups?.reaction ? "reaction" : groups?.action ? "action" : null;
  };

  it.each([
    ["2014 as an action", "You can use it to cast the dimension door spell as an action.", "action"],
    ["2014 use an action", "You can use an action to press one of the cube's faces.", "action"],
    ["2024 Magic action", "While wearing this pendant, you can take a Magic action to regain 2d4 + 2 Hit Points.", "action"],
    ["2024 requires a Magic action", "The candle's magic is activated when the candle is lit, which requires a Magic action.", "action"],
    ["2024 Utilize action", "When blown as a Utilize action, a Signal Whistle produces a sound.", "action"],
    ["bonus action first", "You can take a Bonus Action to speak the command word; as an action you can stop it.", "bonus"],
    ["reaction", "When you are hit by an attack, you can use your reaction to gain a +2 bonus to AC.", "reaction"],
  ])("%s", (_label, text, expected) => {
    expect(kind(text)).toBe(expected);
  });

  it("a spell cast from the item with no wording states nothing", () => {
    expect(kind("While you wear these boots, you can cast Levitate on yourself.")).toBeNull();
  });
});

// =============================================================================
// Rider save readers - charges, activation and conditions from the save's own paragraph
// =============================================================================
describe("DDBItem rider readers", () => {
  it.each([
    ["As an action, you can expend 1 charge to fire a beam.", 1],
    ["you can spend three charges to call the phalanx", 3],
    ["You can expend charges to unleash the flame.", 1],
    ["As a bonus action, expending 1 charge, you twist the pommel.", 1],
    ["When you hit a creature, it must succeed on a saving throw.", null],
  ])("reads the charges in %s", (text, charges) => {
    expect(DDBItem.riderCharges(text)).toBe(charges);
  });

  it.each([
    ["As a Bonus Action, you speak the command word.", "bonus"],
    ["When a creature hits you, you can use your reaction to flash the blade.", "reaction"],
    ["As a Magic action, you point the weapon.", "action"],
    ["An ally is invigorated, allowing it to immediately take a Reaction to attack.", null],
  ])("reads the activation in %s", (text, activation) => {
    expect(DDBItem.riderActivation(text)).toBe(activation);
  });

  it("reads the conditions and duration a failure imposes", () => {
    expect(DDBItem.riderConditions("or have the Paralyzed and Prone conditions until the end of its next turn")).toMatchObject({
      statuses: ["paralyzed", "prone"], expiry: "targetEnd",
    });
    expect(DDBItem.riderConditions("must succeed on a saving throw or be knocked prone")?.statuses).toEqual(["prone"]);
    expect(DDBItem.riderConditions("or become poisoned for 1 minute")).toMatchObject({ statuses: ["poisoned"], seconds: 60 });
    expect(DDBItem.riderConditions("or take 2d6 fire damage")).toBeNull();
  });
});

/**
 * Charge costs of spells cast from an item. DDB writes a fixed cost as the maximum alone and a
 * variable cost as a min-max range (Staff of Healing: Cure Wounds 1-4, Lesser Restoration 2,
 * Mass Cure Wounds 5), so a missing minimum must not fall back to the item's generic cost of 1.
 */
describe("DDBItem.itemSpellChargeCost", () => {
  it.each([
    [{ minNumberConsumed: null, maxNumberConsumed: 2 }, 1, { cost: 2, min: null, max: 2, variable: false }],
    [{ minNumberConsumed: null, maxNumberConsumed: 5 }, 1, { cost: 5, min: null, max: 5, variable: false }],
    [{ minNumberConsumed: 1, maxNumberConsumed: 4 }, 1, { cost: 1, min: 1, max: 4, variable: true }],
    [{ minNumberConsumed: 5, maxNumberConsumed: 5 }, 1, { cost: 5, min: 5, max: 5, variable: false }],
    [{ minNumberConsumed: 0, maxNumberConsumed: 3 }, 1, { cost: 0, min: 0, max: 3, variable: true }],
    [{ minNumberConsumed: 2, maxNumberConsumed: 10 }, 1, { cost: 2, min: 2, max: 10, variable: true }],
    [{ minNumberConsumed: null, maxNumberConsumed: null }, 3, { cost: 3, min: null, max: null, variable: false }],
    [null, null, { cost: 1, min: null, max: null, variable: false }],
  ])("resolves %j (fallback %s)", (limitedUse, fallback, expected) => {
    expect(DDBItem.itemSpellChargeCost(limitedUse, fallback)).toEqual(expected);
  });

  it("compares limits numerically, not as strings", () => {
    expect(DDBItem.itemSpellChargeCost({ minNumberConsumed: "2", maxNumberConsumed: "10" }, 1).variable).toBe(true);
  });

  it("caps scaling at the size of the range and the charges left", () => {
    expect(DDBItem.itemSpellChargeScalingMax(1, 4)).toBe("min(@item.uses.value,4)");
    expect(DDBItem.itemSpellChargeScalingMax(2, 5)).toBe("min(@item.uses.value - 1,4)");
  });
});

// An item spell's cast id is stubbed from "<spell> (<item>) (Legacy)"; on a long item name every
// word shrinks to two letters, so Command and Compulsion on Halberd of Throne's Command both came
// out as castCoHaOfThCoLe and Compulsion's cast replaced Command's.
describe("DDBItem.enricherCastsSpell", () => {
  const uuid = "Compendium.world.spells.Item.airbag";
  const cast = (level?: number | null) => ({ type: "cast", spell: { uuid, ...(level === undefined ? {} : { level }) } }) as unknown as I5eActivity;

  it("treats a levelless enricher cast as the spell's own level", () => {
    expect(DDBItem.enricherCastsSpell([cast()], uuid, 1, 1)).toBe(true);
    expect(DDBItem.enricherCastsSpell([cast(null)], uuid, null, 1)).toBe(true);
  });

  it("keeps casts at other levels or of other spells apart", () => {
    expect(DDBItem.enricherCastsSpell([cast()], uuid, 3, 1)).toBe(false);
    expect(DDBItem.enricherCastsSpell([cast(3)], uuid, 3, 1)).toBe(true);
    expect(DDBItem.enricherCastsSpell([cast()], "Compendium.world.spells.Item.other", 1, 1)).toBe(false);
    expect(DDBItem.enricherCastsSpell([{ type: "utility" } as unknown as I5eActivity], uuid, 1, 1)).toBe(false);
  });
});

describe("DDBItem.castActivityNames", () => {
  const LEGACY = "Fireball (Staff of Fire) (Legacy)";
  const BARE = "Fireball (Staff of Fire)";

  it("keeps the legacy marker in the id whether or not the label shows it", () => {
    expect(DDBItem.castActivityNames(LEGACY, { relinked2024: false, legacySuffix: true })).toEqual({ idName: LEGACY, activityName: LEGACY });
    expect(DDBItem.castActivityNames(LEGACY, { relinked2024: false, legacySuffix: false })).toEqual({ idName: LEGACY, activityName: BARE });
  });

  it("drops the marker from both on a cast relinked to the 2024 printing", () => {
    expect(DDBItem.castActivityNames(LEGACY, { relinked2024: true, legacySuffix: true })).toEqual({ idName: BARE, activityName: BARE });
  });

  it("leaves an unsuffixed name alone", () => {
    expect(DDBItem.castActivityNames(BARE, { relinked2024: false, legacySuffix: false })).toEqual({ idName: BARE, activityName: BARE });
  });
});

describe("DDBItem.uniqueCastActivityId", () => {
  it("keeps a free id unchanged", () => {
    expect(DDBItem.uniqueCastActivityId("castCommanLPOTCL", "Command", new Set(["castBanishLPOTCL"]))).toBe("castCommanLPOTCL");
  });

  it("gives a clashing cast an id of its own, stubbed from the spell name", () => {
    const existing = new Set(["castBaHaOfThCoLe", "castCoHaOfThCoLe"]);
    const id = DDBItem.uniqueCastActivityId("castCoHaOfThCoLe", "Compulsion", existing);
    expect(id).not.toBe("castCoHaOfThCoLe");
    expect(id.startsWith("cast")).toBe(true);
    expect(id).toHaveLength(16);
    // a second clash on the replacement keeps counting
    expect(DDBItem.uniqueCastActivityId("castCoHaOfThCoLe", "Compulsion", new Set([...existing, id]))).not.toBe(id);
  });
});

// DDB ships many 2024 items with the 2014 printing of their spell; a 2024 item links the 2024 spell
// of the same name when the compendium has it.
describe("DDBItem.itemSpellCompendiumEntry", () => {
  const index = [
    { name: "Bless (Legacy)", uuid: "bless14", flags: { ddbimporter: { definitionId: 2016, originalName: "Bless" } }, system: { source: { rules: "2014" } } },
    { name: "Bless", uuid: "bless24", flags: { ddbimporter: { definitionId: 2618861, originalName: "Bless" } }, system: { source: { rules: "2024" } } },
    { name: "Hex", uuid: "hex14", flags: { ddbimporter: { definitionId: 2134, originalName: "Hex" } }, system: { source: { rules: "2014" } } },
  ];
  const itemSpell = (definitionId: number, originalName: string, is2014: boolean): any => ({
    name: `${originalName} (Test Item)${is2014 ? " (Legacy)" : ""}`,
    flags: { ddbimporter: { definitionId, originalName, is2014 } },
  });

  it("links a 2024 item's 2014 spell to the 2024 printing", () => {
    expect(DDBItem.itemSpellCompendiumEntry(index, itemSpell(2016, "Bless", true), true)?.uuid).toBe("bless24");
  });

  it("keeps the 2014 printing when no 2024 spell of that name exists", () => {
    expect(DDBItem.itemSpellCompendiumEntry(index, itemSpell(2134, "Hex", true), true)?.uuid).toBe("hex14");
  });

  it("leaves a 2014 item on the spell DDB names", () => {
    expect(DDBItem.itemSpellCompendiumEntry(index, itemSpell(2016, "Bless", true), false)?.uuid).toBe("bless14");
  });

  it("leaves a 2024 spell link alone", () => {
    expect(DDBItem.itemSpellCompendiumEntry(index, itemSpell(2618861, "Bless", false), true)?.uuid).toBe("bless24");
  });

  it("finds the 2024 printing even when the 2014 one was never munched", () => {
    expect(DDBItem.itemSpellCompendiumEntry(index, itemSpell(99999, "Bless", true), true)?.uuid).toBe("bless24");
  });
});

// =============================================================================
// foodProperty - dnd5e 6.1 nutritious / hydrating, only where the system has them
// =============================================================================
describe("DDBItem.foodProperty", () => {
  const dnd5e = (globalThis as any).CONFIG.DND5E;
  const original = dnd5e.validProperties;
  afterEach(() => {
    dnd5e.validProperties = original;
  });

  const withFood = (food?: string[]) => {
    const consumable = Object.assign(new Set<string>(["mgc"]), food ? { food: new Set(food) } : {});
    dnd5e.validProperties = { ...original, consumable };
  };

  it("makes a Waterskin hydrating and other food nutritious", () => {
    withFood(["hydrating", "nutritious"]);
    expect(DDBItem.foodProperty("Waterskin")).toBe("hydrating");
    expect(DDBItem.foodProperty("Rations")).toBe("nutritious");
    expect(DDBItem.foodProperty("Aboleth Ramen (Rare)")).toBe("nutritious");
  });

  it("adds nothing when the system has no food properties", () => {
    withFood();
    expect(DDBItem.foodProperty("Waterskin")).toBeNull();
    expect(DDBItem.foodProperty("Rations")).toBeNull();
  });
});

describe("DDBItem.restrictionDamageTypes", () => {
  const BREATH = ["acid", "cold", "fire", "force", "lightning", "necrotic", "poison", "psychic", "radiant", "thunder"];
  const sorted = (types: string[]) => [...types].sort();

  it("reads the types a restriction names, with DDB's synonyms", () => {
    expect(sorted(DDBItem.restrictionDamageTypes("Acid, frost, ice, or electrical damage (your pick)."))).toEqual(["acid", "cold", "lightning"]);
    expect(DDBItem.restrictionDamageTypes("the blade deals an extra 2d4 Psychic damage")).toEqual(["psychic"]);
    expect(sorted(DDBItem.restrictionDamageTypes("an extra 1d4 fire and cold damage"))).toEqual(["cold", "fire"]);
  });

  it("prefers the typed amount and skips trigger wording", () => {
    expect(DDBItem.restrictionDamageTypes("When you take thunder damage, your next hit deals an extra 1d4 radiant damage")).toEqual(["radiant"]);
    expect(DDBItem.restrictionDamageTypes("on a hit with a weapon that does Bludgeoning damage")).toEqual([]);
    expect(DDBItem.restrictionDamageTypes("against creatures resistant to fire damage")).toEqual([]);
    expect(DDBItem.restrictionDamageTypes("when you force a creature to move")).toEqual([]);
  });

  it("offers the breath weapon types only for a breath weapon", () => {
    expect(sorted(DDBItem.restrictionDamageTypes("matches your breath type"))).toEqual(BREATH);
    expect(sorted(DDBItem.restrictionDamageTypes("type varies", "<p>Damage of your breath weapon's type.</p>"))).toEqual(BREATH);
    expect(DDBItem.restrictionDamageTypes("while holding your breath")).toEqual([]);
    expect(DDBItem.restrictionDamageTypes("type varies", "<p>No dragons here.</p>")).toEqual([]);
  });
});

describe("DDBItem.freeDuplicateUseUtility", () => {
  const spend = (value = "1") => ({ type: "itemUses", target: "", value, scaling: { mode: "", formula: "" } });
  const item = (activities: Record<string, any>): any => ({ system: { uses: { max: "3" }, activities } });

  it("frees the unnamed utility once a cast spends the item's uses", () => {
    const data = item({
      use: { type: "utility", name: "", consumption: { targets: [spend()] }, effects: [] },
      cast: { type: "cast", name: "Charm Person (Test Item)", consumption: { targets: [spend()] } },
    });
    expect(DDBItem.freeDuplicateUseUtility(data)).toEqual(["use"]);
    expect(data.system.activities.use.consumption.targets).toEqual([]);
    expect(data.system.activities.cast.consumption.targets).toEqual([spend()]);
  });

  it("leaves a named, effect-linked, rolled or other-pool utility, and an item whose casts spend nothing", () => {
    const keep = {
      named: { type: "utility", name: "Enter the Astral Plane", consumption: { targets: [spend()] } },
      linked: { type: "utility", name: "", consumption: { targets: [spend()] }, effects: [{ _id: "eff1" }] },
      rolled: { type: "utility", name: "", consumption: { targets: [spend()] }, roll: { formula: "1d20" } },
      other: { type: "utility", name: "", consumption: { targets: [{ ...spend(), target: "otherItem" }] } },
    };
    const data = item({ ...foundry.utils.deepClone(keep), cast: { type: "cast", consumption: { targets: [spend()] } } });
    expect(DDBItem.freeDuplicateUseUtility(data)).toEqual([]);
    const free = item({ use: { type: "utility", name: "", consumption: { targets: [spend()] } }, cast: { type: "cast", consumption: { targets: [] } } });
    expect(DDBItem.freeDuplicateUseUtility(free)).toEqual([]);
    expect(free.system.activities.use.consumption.targets).toEqual([spend()]);
  });
});

describe("DDBItem.foldSpellPotionDrink", () => {
  const potion = ({ drinkName = "", drinkEffects = ["eff1"], extra = {} as Record<string, any>, castTargets = [] as any[] } = {}): any => ({
    type: "consumable",
    system: {
      type: { value: "potion" },
      uses: { max: "1", spent: 0, autoDestroy: true },
      activities: {
        drink: {
          _id: "drink",
          type: "utility",
          name: drinkName,
          activation: { type: "bonus", value: 1, condition: "", override: true },
          duration: { value: "10", units: "minute", override: true },
          consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] },
          effects: drinkEffects.map((_id) => ({ _id })),
        },
        cast: {
          _id: "cast",
          type: "cast",
          name: "Quickening (Draught of Quickening)",
          spell: { properties: ["vocal", "somatic", "material", "concentration"] },
          consumption: { targets: castTargets },
          effects: drinkEffects.map((_id) => ({ _id })),
        },
        ...extra,
      },
    },
    effects: [{ _id: "eff1", transfer: false }, { _id: "aura", transfer: true }],
  });
  const TEXT = "<p>When you drink this potion, you gain the effect of the Quickening spell for 10 minutes (no Concentration required).</p>";

  it("reads a drink that is a spell", () => {
    expect(DDBItem.isSpellPotionText(TEXT)).toBe(true);
    expect(DDBItem.isSpellPotionText("<p>When you drink this potion, you gain the “small” effect of the Shrinking spell.</p>")).toBe(true);
    expect(DDBItem.isSpellPotionText("<p>When you drink this potion, you can cast the level 2 version of the Lull spell (save DC 13).</p>")).toBe(true);
    expect(DDBItem.isSpellPotionText("<p>When you drink this potion, you regain 2d4 Hit Points. It tastes like a spell.</p>")).toBe(false);
    expect(DDBItem.isSpellPotionText("<p>Applying the oil takes 10 minutes. The creature then gains the effect of the Mist spell.</p>")).toBe(false);
    expect(DDBItem.isSpellPotionText("<p>When you drink this potion, you can cast the Lull spell (save DC 13) at will for 1 hour.</p>")).toBe(false);
  });

  it("folds the drink into the cast: its activation, duration and the potion", () => {
    const data = potion();
    expect(DDBItem.foldSpellPotionDrink(data, "cast", TEXT)).toBe("drink");
    const cast = data.system.activities.cast;
    expect(Object.keys(data.system.activities)).toEqual(["cast"]);
    expect(cast.activation).toEqual({ type: "bonus", value: 1, condition: "", override: true });
    expect(cast.duration).toMatchObject({ value: "10", units: "minute", override: true });
    expect(cast.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(cast.effects).toEqual([]);
    expect(data.effects.map((effect: any) => effect._id)).toEqual(["aura"]);
  });

  it("keeps a cast's own consumption and shows a rolled duration as special", () => {
    const data = potion({ castTargets: [{ type: "itemUses", target: "", value: "1" }] });
    DDBItem.foldSpellPotionDrink(data, "cast", "<p>When you drink this potion, you gain the effect of the Quickening spell for 1d4 hours.</p>");
    expect(data.system.activities.cast.consumption.targets).toHaveLength(1);
    expect(data.system.activities.cast.duration).toMatchObject({ units: "spec", special: "1d4 hours", concentration: false, override: true });
  });

  it("takes the duration from the spell sentence, not from other text", () => {
    const data = potion();
    // the drink's own parse reads the first duration in the text
    data.system.activities.drink.duration = { value: "1", units: "hour", override: true };
    DDBItem.foldSpellPotionDrink(data, "cast", "<p>It fizzes for 1 hour after it is opened. When you drink this potion, you gain the effect of the Quickening spell for 10 minutes (no Concentration required).</p>");
    expect(data.system.activities.cast.duration).toMatchObject({ value: "10", units: "minute", override: true });
    const rolled = potion();
    DDBItem.foldSpellPotionDrink(rolled, "cast", "<p>Its fumes linger for 1d4 hours. When you drink this potion, you gain the effect of the Quickening spell for 1 minute (no Concentration required).</p>");
    expect(rolled.system.activities.cast.duration).toMatchObject({ value: "1", units: "minute" });
    const none = potion();
    none.system.activities.drink.duration = { value: "1", units: "hour", override: true };
    DDBItem.foldSpellPotionDrink(none, "cast", "<p>It fizzes for 1 hour after it is opened. When you drink this potion, you gain the effect of the Quickening spell (no Concentration required).</p>");
    expect(none.system.activities.cast.duration).toBeUndefined();
  });

  it("leaves the spell's duration alone when the potion keeps its concentration", () => {
    const data = potion();
    data.system.activities.cast.spell.properties = ["vocal", "somatic", "material"];
    DDBItem.foldSpellPotionDrink(data, "cast", TEXT);
    expect(data.system.activities.cast.duration).toBeUndefined();
    expect(data.system.activities.cast.activation).toMatchObject({ type: "bonus", override: true });
  });

  it("leaves a named drink, another activity or other text alone", () => {
    expect(DDBItem.foldSpellPotionDrink(potion({ drinkName: "Drink" }), "cast", TEXT)).toBeNull();
    expect(DDBItem.foldSpellPotionDrink(potion({ extra: { other: { _id: "other", type: "save" } } }), "cast", TEXT)).toBeNull();
    expect(DDBItem.foldSpellPotionDrink(potion(), "cast", "<p>Pour it out to gain the effect of the Quickening spell.</p>")).toBeNull();
    const oil = potion();
    oil.system.type.value = "trinket";
    expect(DDBItem.foldSpellPotionDrink(oil, "cast", TEXT)).toBeNull();
  });
});

describe("DDBItem.durationText", () => {
  const WEAPON = "<p>Proficiency with a Blunt Stick lets you add your bonus.</p><p>This weapon has the following mastery property. Daze. If you hit, the target is slowed until the start of your next turn.</p>";

  it("leaves a weapon's mastery property out of the duration text", () => {
    expect(DDBItem.durationText(WEAPON, "weapon")).not.toContain("next turn");
    expect(DDBItem.durationText(WEAPON, "weapon")).toContain("Blunt Stick");
  });

  it("keeps a weapon's text after its mastery paragraph, in either layout", () => {
    const own = "<p>This weapon has the following mastery property. To use this property, you must have a feature that lets you use it.</p><p><strong>Daze.</strong> The target is slowed until the start of your next turn.</p>";
    const container = `<div class="mastery-container"><hr>${own}</div>`;
    const headingOnly = "<p>This weapon has the following mastery property.</p><p><strong>Daze.</strong> Slowed until the start of your next turn.</p>";
    const plural = "<p>This weapon has the following mastery properties. To use these properties, you must have a feature that lets you use them.</p><p><strong>Daze.</strong> A shove.</p><p><strong>Drag.</strong> Slowed until the start of your next turn.</p>";
    // both properties in one paragraph: the paragraph after it is no property and stays
    const pluralShared = "<p>This weapon has the following mastery properties. To use these properties, you must have a feature that lets you use them.</p><p><strong>Daze.</strong> A shove. <strong>Drag.</strong> Slowed until the start of your next turn.</p>";
    // the full stop after the label's tags, and a titled magic feature after the properties
    const pluralOutside = "<p>This weapon has the following mastery properties.</p><p><em>Daze</em>. A shove.</p><p><em>Drag</em>. Slowed until the start of your next turn.</p>";
    const titled = DDBItem.durationText(`${pluralOutside}<p><strong>Radiant Burst.</strong> The blade glows for 1 hour.</p>`, "weapon");
    expect(titled).toContain("1 hour");
    expect(titled).not.toContain("next turn");
    for (const mastery of [WEAPON, own, container, headingOnly, plural, pluralShared, pluralOutside]) {
      const text = DDBItem.durationText(`${mastery}<p>Once per dawn the blade glows for 1 hour.</p>`, "weapon");
      expect(text).toContain("1 hour");
      expect(text).not.toContain("next turn");
    }
  });

  it("keeps a weapon's own durations and every other item's text", () => {
    expect(DDBItem.durationText("<p>The blade glows for 1 hour.</p>", "weapon")).toContain("1 hour");
    expect(DDBItem.durationText(WEAPON, "equipment")).toContain("next turn");
  });
});

describe("DDBItem.firstDurationMatch", () => {
  const UNITS = "day|days|hour|hours|instant|instantaneous|minute|minutes|round|rounds|turn|turns|year|years";
  const first = (text: string) => DDBItem.firstDurationMatch(text, UNITS);

  it("reads a counted duration", () => {
    expect(first("The glow lasts for 1 hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("It lasts 10 minutes.")).toEqual({ value: "10", unit: "minutes" });
    expect(first("until the end of your next turn")).toEqual({ value: "", unit: "turn" });
  });

  it("skips word fragments, rates and an uncounted year", () => {
    expect(first("It holds a daylight spell and is turned into ash instantly.")).toBeNull();
    expect(first("Once per day, you fall 60 feet per round.")).toBeNull();
    expect(first("After one year it wakes. The light lasts for 1 hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("It glows for an hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("It answers within an hour.")).toEqual({ value: "", unit: "hour" });
    expect(first("It costs a charge for each hour, once each turn, every 10 minutes; it lasts 8 hours.")).toEqual({ value: "8", unit: "hours" });
    expect(first("It hums per 10 minutes.")).toBeNull();
    expect(first("You can use it 3 times a day, once a day at dusk, or twice an hour; the song lasts 1 minute.")).toEqual({ value: "1", unit: "minute" });
    expect(first("If it is used twice in 24 hours, the warrior is free; he stays for 1 hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("Summon it once a day for 7 consecutive days, or stay attuned for 24 consecutive hours.")).toBeNull();
    expect(first("It can be used several times a day.")).toBeNull();
    expect(first("A creature is affected only once during a turn; the ward lasts for 3 consecutive rounds.")).toEqual({ value: "3", unit: "rounds" });
    expect(first("The ward lasts for 3 consecutive years.")).toEqual({ value: "3", unit: "years" });
    expect(first("The ward lasts for 1d12 hours.")).toEqual({ value: "", unit: "hours" });
    expect(first("The limb regrows over 1d6 + 1 days.")).toEqual({ value: "", unit: "days" });
    expect(first("It flares every 1d4 hours and fades after 2 days.")).toEqual({ value: "2", unit: "days" });
    expect(first("It wakes every 1d6 + 1 days and sleeps for 8 hours.")).toEqual({ value: "8", unit: "hours" });
  });

  it("reads one of an uncounted unit after for the next, for a or lasts an", () => {
    expect(first("For the next hour, you gain a +3 bonus.")).toEqual({ value: "1", unit: "hour" });
    expect(first("The spell lasts for one minute.")).toEqual({ value: "1", unit: "minute" });
    expect(first("The glow lasts an hour.")).toEqual({ value: "1", unit: "hour" });
  });

  it("reads an uncounted turn only after a word like your or next, not the verb", () => {
    expect(first("Your hands turn into claws. For 1 minute, you grapple well.")).toEqual({ value: "1", unit: "minute" });
    expect(first("Your eyes turn a sickly crimson, and it turns the liquid invisible.")).toBeNull();
    expect(first("until the start of its next turn")).toEqual({ value: "", unit: "turn" });
    expect(first("at the end of each of your turns")).toEqual({ value: "", unit: "turns" });
    expect(first("A creature that turns invisible, or this turns the cloak to wings.")).toBeNull();
    expect(first("It ends at the end of that turn.")).toEqual({ value: "", unit: "turn" });
    expect(first("until the start of the target's turn")).toEqual({ value: "", unit: "turn" });
    expect(first("The ward ends at the end of your following turn.")).toEqual({ value: "", unit: "turn" });
    expect(first("at the start of each of the wounded creature's turns")).toEqual({ value: "", unit: "turns" });
  });

  it("skips time a thing takes or needs and a window of immunity", () => {
    expect(first("A reader must spend 80 hours studying it. The curse lasts 1 minute.")).toEqual({ value: "1", unit: "minute" });
    expect(first("The target is immune to it for 24 hours.")).toBeNull();
    expect(first("It takes 1d4 days to leave the body.")).toBeNull();
    expect(first("Boil the stew for 10 minutes or longer; it then lasts 1 hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("If you spend 48 hours over a period of 6 days studying it, you learn. The ward lasts 1 minute.")).toEqual({ value: "1", unit: "minute" });
    expect(first("It can't do so again until 7 days have passed, or within the span of 10 days.")).toBeNull();
    expect(first("The stew can sustain four creatures for one day.")).toBeNull();
    expect(first("After spending 1 minute applying the balm, you gain resistance for 1 hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("It takes 10 minutes to prepare; the ward lasts for 1 hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("The draught nourishes you and protects you from fire for one hour.")).toEqual({ value: "1", unit: "hour" });
    expect(first("The target remains weakened until 2 days have passed.")).toEqual({ value: "2", unit: "days" });
    expect(first("It can't be used again until 8 hours have elapsed.")).toBeNull();
    expect(first("The book is powerless for 1d 100 years.")).toEqual({ value: "", unit: "years" });
  });
});

describe("DDBItem.coveredByOtherProficiency", () => {
  const boomerang = DICTIONARY.actor.proficiencies.find((prof) => prof.type === "Weapon" && prof.name === "Boomerang");

  it("covers the Boomerang type for a character proficient with the javelin", () => {
    expect(boomerang?.properties).toMatchObject({ ret: true });
    expect(DDBItem.coveredByOtherProficiency(boomerang, [{ name: "Javelin" }])).toBe(true);
    expect(DDBItem.coveredByOtherProficiency(boomerang, [{ name: "javelin" }])).toBe(true);
  });

  it("covers nothing without that proficiency or for a type with no alias", () => {
    expect(DDBItem.coveredByOtherProficiency(boomerang, [{ name: "Dagger" }])).toBe(false);
    expect(DDBItem.coveredByOtherProficiency(boomerang, undefined)).toBe(false);
    const javelin = DICTIONARY.actor.proficiencies.find((prof) => prof.type === "Weapon" && prof.name === "Javelin");
    expect(DDBItem.coveredByOtherProficiency(javelin, [{ name: "Javelin" }])).toBe(false);
  });
});

describe("DDBItem consumable trinket uses", () => {
  // a character's nickname replaces the definition's name; DDB's own is kept apart
  const uses = (name: string, tags: string[] = [], nickname = name) => {
    const fake: any = {
      data: { system: { uses: {} } },
      ddbItem: {},
      actionData: {},
      systemType: { value: "trinket" },
      ddbDefinition: { name: nickname, tags, magic: false },
      rawDDBName: name,
      isSpellwrought: false,
    };
    (DDBItem.prototype as any)._generateConsumableUses.call(fake);
    return fake.data.system.uses;
  };

  it("spends a stacked trinket the dictionary lists as used up, and keeps other trinkets reusable", () => {
    expect(uses("Insect Repellent-Salve", ["Utility"]).autoDestroy).toBe(true);
    expect(uses("Tej").autoDestroy).toBe(true);
    expect(uses("Tej", [], "Bug Goo").autoDestroy).toBe(true);
    expect(uses("Candle", ["Consumable"]).autoDestroy).toBe(true);
    expect(uses("Rope, Hempen (50 feet)", ["Utility"]).autoDestroy).toBe(false);
  });

  it("spends DDB's explosives from the stack", () => {
    expect(uses("Smoke Grenade", ["Explosives"]).autoDestroy).toBe(true);
    expect(uses("Gunpowder (keg)", ["Explosives"]).autoDestroy).toBe(true);
  });

  it("spends the untagged Where Evil Lives gear that is used up, and lists its kept handouts as loot", () => {
    expect(uses("Balm of Shifting Form").autoDestroy).toBe(true);
    expect(uses("Spell Form of Erasure").autoDestroy).toBe(true);
    expect(uses("Glowing Poison Recipe").autoDestroy).toBe(false);
    // its ten secrets and the rat's cheese-gated pointing need uses, which loot has none of
    expect(DICTIONARY.equipment.LOOT_ITEM).not.toEqual(expect.arrayContaining(["Book of Secrets"]));
    expect(DICTIONARY.equipment.LOOT_ITEM).not.toEqual(expect.arrayContaining(["Treasure Rat"]));
    expect(DICTIONARY.equipment.LOOT_ITEM).toEqual(expect.arrayContaining(["Dragon Compass", "House Deed", "Unsigned Infernal Contract"]));
  });
});

describe("DDBItem.poisonSubtype", () => {
  const dnd5e = (globalThis as any).CONFIG.DND5E;
  const original = dnd5e.consumableTypes;
  beforeEach(() => {
    dnd5e.consumableTypes = { poison: { subtypes: { contact: "", ingested: "", inhaled: "", injury: "" } } };
  });
  afterEach(() => {
    dnd5e.consumableTypes = original;
  });

  it("reads the 2014 name's suffix, the first of two", () => {
    expect(DDBItem.poisonSubtype("Drow Poison (Injury)", "")).toBe("injury");
    expect(DDBItem.poisonSubtype("Test Toxin (Ingested or Injury)", "")).toBe("ingested");
  });

  it("reads the text when the name has no suffix, and is empty when neither names one", () => {
    expect(DDBItem.poisonSubtype("Test Venom", "<p><em>Inhaled Poison.</em> A creature that breathes it</p>")).toBe("inhaled");
    expect(DDBItem.poisonSubtype("Test Venom (vial)", "<p>Coat a weapon.</p>")).toBe("");
  });

  it("is empty when the system registers no poison subtypes", () => {
    dnd5e.consumableTypes = {};
    expect(DDBItem.poisonSubtype("Drow Poison (Injury)", "")).toBe("");
  });
});

describe("DDBItem save outcome wordings", () => {
  it("reads half on a success only for damage", () => {
    expect(DDBItem.ITEM_HALF_ON_SUCCESS.test("On a successful save, a creature takes half as much fire and cold damage.")).toBe(true);
    expect(DDBItem.ITEM_HALF_ON_SUCCESS.test("On a success, the target moves half as much on its next turn.")).toBe(false);
    expect(DDBItem.ITEM_HALF_ON_SUCCESS.test("The target moves half as much on a successful save.")).toBe(false);
    expect(DDBItem.ITEM_HALF_ON_SUCCESS.test("It takes 2d6 fire damage, or half that much on a successful one.")).toBe(true);
    expect(DDBItem.ITEM_HALF_ON_SUCCESS.test("It makes a DC 13 Dexterity saving throw, taking half damage from the blast on a success.")).toBe(true);
    expect(DDBItem.HALF_DAMAGE.test("or half as much on a successful one")).toBe(true);
    expect(DDBItem.HALF_DAMAGE.test("On a success, the target moves half as much")).toBe(false);
  });

  it("ties earlier damage to a save only through an unless about the save", () => {
    expect(DDBItem.SAVE_DECIDES_EARLIER_DAMAGE.test("It takes 2d6 fire damage unless it succeeds on a DC 13 Dexterity saving throw.")).toBe(true);
    expect(DDBItem.SAVE_DECIDES_EARLIER_DAMAGE.test("It takes 2d6 fire damage and must save or be Restrained unless it is Huge.")).toBe(false);
    expect(DDBItem.SAVE_DECIDES_EARLIER_DAMAGE.test("It takes 2d6 fire damage unless it makes a DC 15 Con. saving throw.")).toBe(true);
    expect(DDBItem.SAVE_DECIDES_EARLIER_DAMAGE.test("It takes 2d6 fire damage and is Poisoned; neither happens unless it fails.")).toBe(true);
    // an unless clause ends at a comma, so a save or roll after it is not what it is about
    expect(DDBItem.SAVE_DECIDES_EARLIER_DAMAGE.test("It takes 2d6 fire damage unless it is Huge, and must succeed on a DC 13 Strength saving throw or be Prone.")).toBe(false);
    expect(DDBItem.SAVE_DECIDES_EARLIER_DAMAGE.test("It takes 3d6 poison damage and must succeed on a DC 15 Constitution saving throw or be Poisoned unless immune, and can roll a Hit Die.")).toBe(false);
  });
});
