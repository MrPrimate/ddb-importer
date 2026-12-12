// @vitest-environment jsdom
// The enricher barrel loads first: importing DDBMonsterFeatureEnricher directly re-enters the
// enricher tree mid-evaluation and DDBGenericEnricher extends an undefined mixin.
import { DDBMonsterFeatureEnricher, MonsterEnrichers } from "../../../src/parser/enrichers/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => installActivityConfigStubs());

describe("monster enricher resolution", () => {
  function monsterHint(monsterName: string, name: string): string | null {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    enricher.monsterName = monsterName;
    enricher.name = name;
    enricher.is2014 = false;
    enricher.monsterHintName = null;
    enricher._getMonsterNameHint();
    return enricher.monsterHintName;
  }

  it("registers a class for every generic feature-name route", () => {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    const hints = new Set([
      ...Object.values(enricher.GENERIC_FEATURE_NAME),
      ...Object.values(enricher.GENERIC_FEATURE_NAME_STARTS_WITH),
      ...Object.values(enricher.GENERIC_FEATURE_NAME_INCLUDES),
    ]);
    // Multiattack routes to Generic on purpose, with no class, to keep it unenriched
    expect([...hints].filter((hint) => hint !== "Multiattack" && !enricher.GENERIC_ENRICHERS[hint])).toEqual([]);
  });

  it("prefers a monster's own enricher over a generic feature name", () => {
    expect(MonsterEnrichers.Zikzokrishka?.LairActions).toBeDefined();
    expect(monsterHint("Zikzokrishka", "Lair Actions")).toBe("Zikzokrishka");
  });

  it("keeps the generic enricher for a monster without its own", () => {
    expect(monsterHint("Test Wyrm", "Lair Actions")).toBe("Generic");
  });

  it("routes every body form or size of a monster to its own enrichers", () => {
    expect(MonsterEnrichers.UnspeakableHorror?.BileHex).toBeDefined();
    expect(monsterHint("Unspeakable Horror (Oozing Organs)", "Bile Hex")).toBe("Unspeakable Horror");
    expect(MonsterEnrichers.WitchlightHand?.PixieDust).toBeDefined();
    expect(monsterHint("Witchlight Hand (Small)", "Pixie Dust (1/Day)")).toBe("Witchlight Hand");
    expect(MonsterEnrichers.AnimatedBreath?.LightningBurst).toBeDefined();
    expect(monsterHint("Animated Breath (Lightning Form)", "Lightning Burst (Lightning Form Only)")).toBe("Animated Breath");
    expect(MonsterEnrichers.PlanarIncarnate?.EnergyBolt).toBeDefined();
    expect(monsterHint("Planar Incarnate (Celestial Form)", "Energy Bolt")).toBe("Planar Incarnate");
    expect(monsterHint("Planar Incarnate (Fiend Form)", "Planar Exhalation (Recharge 5-6)")).toBe("Planar Incarnate");
  });

  it("routes every age of a dragon family to the family's enrichers", () => {
    expect(MonsterEnrichers.TimeDragon?.TimeBreath).toBeDefined();
    for (const name of ["Time Dragon Wyrmling", "Young Time Dragon", "Adult Time Dragon", "Ancient Time Dragon"]) {
      expect(monsterHint(name, "Time Breath (Recharge 5-6)")).toBe("Time Dragon");
    }
  });

  it.each([
    ["Telekinetic Deflection", "Parry"],
    ["Arcane Defense", "Shield"],
    ["Blink Step", "Teleport"],
    ["Flaming Blade", "Illumination"],
    ["Soul Light", "Illumination"],
    ["Avoidant Translation", "Parry"],
    ["Excited to Be Here", "Ambusher"],
    ["Lightning Flourish", "Up To Targets"],
    ["Overriding Theorem", "Up To Targets"],
    ["Miasmal Flow", "Ends Inside Damage"],
    ["Shadow Slip", "Ends Inside Damage"],
    ["Surge of Artistry", "Ends Inside Damage"],
    ["Spiny Hide", "Barbed Hide"],
    ["Arcane Spear", "Arcane Spear"],
    ["Desiccating Breath", "Desiccating Breath"],
    ["Disorienting Breath", "Disorienting Breath"],
    ["Magic Shield", "Parry"],
    ["Brain Burn", "Up To Targets"],
    ["Glyph of Shielding", "Parry"],
    ["Void Eyes", "Up To Targets"],
    ["Blinding Rot", "Up To Targets"],
    ["Protective Shield", "Protection"],
    ["Spectral Dagger", "Spectral Dagger"],
    ["Whispers of Compulsion", "Up To Targets"],
    ["Cultists of Orcus", "Cult Benefits"],
    ["Lightning Strikes", "Up To Targets"],
    ["Surreal Step", "Teleport"],
    ["Whirlpool Step", "Teleport"],
    ["Mounted Evasion", "Evasion"],
    ["Always Thinking Ahead", "Ambusher"],
    ["Dragon Fanatic", "Dark Devotion"],
    ["Flash Step", "Teleport"],
    ["Sinister Devotion", "Dark Devotion"],
    ["Alert", "Ambusher"],
    ["Blizzard Escape", "Teleport"],
    ["Giant's Strikes (Recharge 5-6)", "Chosen Damage Type"],
    ["Lightning Barrage (Recharge 5-6)", "Up To Targets"],
    ["Psychic Wave (Recharge 6)", "Up To Targets"],
    ["Tempest Call (Requires Storm Rune)", "Chosen Damage Type"],
    ["Watchful Eyes", "Ambusher"],
    ["Combat Ready", "Ambusher"],
    ["Dictate (Recharge 5-6)", "Up To Targets"],
    ["Eternal Vigil", "Ambusher"],
    ["Instinctive Reflexes", "Ambusher"],
    ["Evasive Teleportation", "Teleport"],
    ["Brutal Critical", "Brutal Critical"],
    ["Dawnmartyr's Grace (1/Long Rest)", "Chosen Damage Type"],
    ["Dawnmartyr's Rebuke", "Chosen Damage Type"],
    ["Shadow Smite (1/Turn)", "Chosen Damage Type"],
    ["Focused", "Concentration Advantage"],
    ["Supernatural Focus", "Concentration Advantage"],
    ["Force Bolts (Recharge 5-6)", "Up To Targets"],
    ["Spirit Away", "Up To Targets"],
    ["No Mercy", "Improved Critical"],
    ["Healing Word (4th Level)", "Cast Healing"],
    ["Healing Word (5th Level)", "Cast Healing"],
    ["Faerie Illumination", "Illumination"],
    ["Near-Death Experience", "Teleport"],
    ["Absorb Blow", "Damage Reduction"],
    ["Self-Preservation", "Damage Reduction"],
    ["Chromatic Rapier", "Chosen Damage Type"],
    ["Dazzling Visage", "Displacement"],
    ["Speed Spike", "Teleport"],
    ["Incessant Gibberish", "Concentration Disadvantage Aura"],
    ["Pacification", "Teleport"],
    ["Unfettered Steps", "Ignores Difficult Terrain"],
    ["Unholy Beam", "Next Attack Advantage"],
    ["Distracting Glitter", "Parry"],
    ["Fateful Bolt", "Next Attack Advantage"],
    ["Inquisitive Eye", "Marked Target"],
    ["Mark of Tharashk", "Marked Target"],
    ["Quick Disguise", "Observer Check"],
    ["Spontaneous Barrier", "Protection"],
    ["Temporal Disruption", "Teleport"],
    ["Words of Reason", "Ally Buff Aura"],
    ["Camouflage Generator", "Basic Actions"],
    ["Diabolic Ward", "Displacement"],
    ["Resilient Flesh", "Damage Reduction"],
    ["Forbidden Knowledge", "Up To Targets"],
    ["Forced Mutations", "Up To Targets"],
    ["Inspiring Rally", "Up To Targets"],
    ["Possess Dead", "Fortify"],
    ["Barbed Spear (Humanoid or Hybrid Form Only)", "Infernal Wound"],
    ["Brand", "Teleport"],
    ["Impossible Geometry", "Placed Zone"],
    ["Possessive Aura", "Turn Start Aura Save"],
    ["Transformation", "Transforms Into"],
    ["Twisted Reflection", "Up To Targets"],
    ["Eldritch Jaunt", "Teleport"],
    ["Misty Burst", "Teleport"],
    ["Rust's Grip", "Staged Save"],
    ["Unearth Ruins", "Placed Zone"],
    ["Blood-Soaked Resolve", "Bloodied Fury"],
    ["Rolling Mass", "Ignores Difficult Terrain"],
    ["Tongue Twister", "Cast Failed Save"],
    ["Twisted Transformation", "Cast Failed Save"],
    ["Freezing Counterspell", "Cast Failed Save"],
    ["Defile", "Cast Failed Save"],
    ["Sticky Ball", "Adhesive"],
    ["Fiery Body", "Heated Body"],
    ["Soulfire Nimbus", "Damage Aura"],
    ["Slayer's Advantage", "Ambusher"],
    ["Slippery Serpent", "Condition Save Advantage"],
    ["Otherworldly Calm", "Condition Save Advantage"],
    ["Night Children", "Summon Creatures"],
    ["Summon Fiend", "Summon Creatures"],
    ["Nether Step", "Teleport"],
    ["Fey Fade", "Teleport"],
    ["Cursed Gaze", "Turn Start Aura Save"],
    ["Maddening Voices", "Turn Start Aura Save"],
    ["Bravery", "Brave"],
    ["Piper at the Gate", "Summon Creatures"],
    ["Piper at the Gate (1/Round)", "Summon Creatures"],
    ["Ember Flame", "Illumination"],
    ["Natural Light", "Illumination"],
    ["Danger Sense", "Ability Save Advantage"],
    ["Darkness Hypersensitivity", "Sunlight Sensitivity"],
    ["Desperate Hunger", "Bloodied Fury"],
    ["Divine Blessing", "Condition Save Advantage"],
    ["Divine Fists", "Chosen Damage Type"],
    ["Divine Weapons", "Chosen Damage Type"],
    ["Enchanted Weapons", "Chosen Damage Type"],
    ["Encourage Growth", "Placed Zone"],
    ["Essence of Rage", "Essence of Rage"],
  ])("routes %s to the %s generic", (name, generic) => {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    expect(enricher._genericFeatureHint(name)).toBe(generic);
  });

  it("routes only the printed Healing Word castings, not one casting the spell", () => {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    expect(enricher._genericFeatureHint("Healing Word (1/Day)")).not.toBe("Cast Healing");
  });

  function auraHint(text: string): string | null {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    enricher.ddbParser = { strippedHtml: text } as any;
    return enricher._genericFeatureHint("Cold Aura");
  }

  it.each([
    ["the target's turn", "Any creature that starts its turn within 10 feet of the test toad takes 3 (1d6) Cold damage.", "Turn Start Aura Save"],
    ["the monster's turn", "At the start of each of the test wight's turns, each creature within 5 feet of it takes 4 (1d8) Cold damage.", "Damage Aura"],
    ["the monster's turn sparing its kind", "At the end of each of the test swarm's turns, each creature that isn't a test eel within 5 feet of it takes 4 (1d8) Cold damage.", "Turn Start Aura Save"],
    ["the monster's turn on hostile creatures", "At the start of each of the test wight's turns, each hostile creature within 5 feet of it takes 4 (1d8) Cold damage.", "Turn Start Aura Save"],
    ["the monster's turn on creatures of its choice", "At the start of each of the test wight's turns, each creature of its choice within 5 feet of it takes 4 (1d8) Cold damage.", "Turn Start Aura Save"],
    ["the monster's turn with a save", "At the start of each of the test wight's turns, each creature within 15 feet of it must succeed on a DC 14 Constitution saving throw or take 7 (2d6) Cold damage.", "Turn Start Aura Save"],
  ])("routes a shared aura name read on %s", (_label, text, hint) => {
    expect(auraHint(text)).toBe(hint);
  });
});

describe("text-resolved generics", () => {
  function textHint(name: string, text: string, type = "special"): string | null {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    enricher.name = name;
    enricher.ddbParser = { strippedHtml: text, type, actionData: {} } as any;
    return enricher._genericTextHint();
  }

  /** The enricher a whole lookup loads: the name hints, the monster's group, then the generic fallback. */
  function resolve(name: string, text: string, type = "special"): unknown {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    enricher.monsterName = "Test Lookout";
    enricher.name = name;
    enricher.is2014 = false;
    enricher.ddbParser = { strippedHtml: text, type, actionData: {} } as any;
    enricher._getNameHint();
    return enricher._loadEnricherData();
  }

  it("loads Elusive through the whole lookup, and Basic Actions for a Disengage or Hide bonus action", () => {
    expect(resolve("Elusive", "No attack roll has advantage against the test lookout unless it is incapacitated.")).toBeInstanceOf(MonsterEnrichers.Generic.Elusive);
    expect(resolve("Elusive", "The test lookout takes the Disengage or Hide action.", "bonus")).toBeInstanceOf(MonsterEnrichers.Generic.BasicActions);
  });

  it("resolves Elusive by what it does, leaving a Disengage or Hide bonus action to Basic Actions", () => {
    expect(textHint("Elusive", "Elusive. No attack roll has advantage against the test spy unless it is incapacitated.")).toBe("Elusive");
    expect(textHint("Elusive", "Elusive. The test drake has advantage on ability checks and saving throws made to avoid or escape an effect that would grapple it.")).toBe("Elusive");
    expect(textHint("Elusive", "The test kender takes the Disengage or Hide action.", "bonus")).toBe("Basic Actions");
  });

  it("loads Condition Save Disadvantage by text for any feature name", () => {
    const text = "Weak Will. The test blob has Disadvantage on saving throws to avoid or end the Charmed condition.";
    expect(textHint("Weak Will", text)).toBe("Condition Save Disadvantage");
    expect(resolve("Weak Will", text)).toBeInstanceOf(MonsterEnrichers.Generic.ConditionSaveDisadvantage);
  });

  it("loads Rolled Damage Type by text for any feature name", () => {
    const text = "Hit: 7 (2d6) damage. Roll a d4 to determine the damage type: 1, acid; 2, cold; 3, fire; 4, lightning.";
    expect(textHint("Test Blast", text)).toBe("Rolled Damage Type");
    expect(resolve("Test Blast", text)).toBeInstanceOf(MonsterEnrichers.Generic.RolledDamageType);
  });

  it("loads Grapple Instead by text for any feature name", () => {
    const text = "Hit: 7 (1d8 + 3) bludgeoning damage. Instead of dealing damage, the test ghoul can grapple the target (escape DC 14).";
    expect(textHint("Slam (Ghoul Form Only)", text)).toBe("Grapple Instead");
    expect(resolve("Slam (Ghoul Form Only)", text)).toBeInstanceOf(MonsterEnrichers.Generic.GrappleInstead);
  });

  it("loads Save On Hit by text for a feature with no name row", () => {
    const text = "Ranged Weapon Attack: +6 to hit, range 20/40 ft., one creature. Hit: The target must make a DC 13 Dexterity saving throw, taking 13 (3d8) acid damage on a failed save, or half as much damage on a successful one.";
    expect(textHint("Spit Acid", text)).toBe("Save On Hit");
    expect(resolve("Spit Acid", text)).toBeInstanceOf(MonsterEnrichers.Generic.SaveOnHit);
  });

  it("loads Two Heads for a Two-Headed trait", () => {
    expect(resolve("Two-Headed", "The test dog has advantage on Wisdom (Perception) checks.")).toBeInstanceOf(MonsterEnrichers.Generic.TwoHeads);
  });

  it.each([
    ["Turning Immunity", "TurnResistance"],
    ["Heart of Hruggek", "ConditionSaveAdvantage"],
    ["Eerie Resemblance", "ObserverCheck"],
    ["Tail Spine", "TailSpike"],
    ["Vile Curse", "StatusRider"],
    ["Slam (Bite in Spider Form)", "FormDamageType"],
    ["Wounded Fury", "WoundedFury"],
    ["Panpipes", "Panpipes"],
    ["Ash Puff", "StatusRider"],
    ["Undead Slayer", "CreatureTypeExtraDamage"],
    ["Soul Sentry", "CreatureTypeExtraDamage"],
    ["Silvered Rapier", "SilveredWeapon"],
    ["Poison Spores", "StatusRider"],
    ["1 Beguiling Gaze", "StatusRider"],
    ["2 Hypnotic Gaze", "StatusRider"],
    ["Caustic Spores", "OngoingDamage"],
    ["Disfigured Second Head", "TwoHeads"],
    ["Second Head", "TwoHeads"],
    ["One with Shadows", "Invisibility"],
    ["Brave Devotion", "ConditionSaveAdvantage"],
    ["Parry and Counter", "Parry"],
    ["Eye of Frost", "StatusRider"],
    ["Giant Slayer", "CreatureTypeExtraDamage"],
    ["Duck and Cover", "Parry"],
    ["Doomvault Devotion", "ConditionSaveAdvantage"],
    ["Glowing", "Illumination"],
    ["Shell", "ShellDefense"],
    ["Adhesive Blossoms", "Adhesive"],
    ["Reduced Threat", "ReducedThreat"],
    ["Barkskin", "MinimumArmorClass"],
    ["Mental Resistance", "ConditionSaveAdvantage"],
    ["Nurtured One of Yurtrus", "Resilience"],
    ["Uncanny Smell", "KeenSenses"],
    ["Turn Resistance Aura", "TurnResistance"],
    ["Yellow Blossom", "OngoingDamage"],
    ["Elf", "FeyAncestry"],
    ["Elven", "FeyAncestry"],
  ])("loads the shared enricher for %s", (name, enricher) => {
    const Generic = MonsterEnrichers.Generic as Record<string, new (...args: any[]) => unknown>;
    expect(resolve(name, "The test fiend has a trait.")).toBeInstanceOf(Generic[enricher]);
  });
});

describe("Vladimir Horngaard", () => {
  it("loads the greatsword's own enricher through the monster table, whose name has no class name form", () => {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    enricher.monsterName = "Vladimir Horngaard";
    enricher.name = "+2 Greatsword";
    enricher.is2014 = true;
    enricher.ddbParser = { strippedHtml: "Hit: 13 (2d8 + 4) slashing damage.", type: "action", actionData: {} } as any;
    enricher._getNameHint();
    expect(enricher._loadEnricherData()).toBeInstanceOf(MonsterEnrichers.VladimirHorngaard.Greatsword);
  });
});

describe("Ogrémoch", () => {
  it("loads Illuminating Crystals through the monster table, as the accented name has no folder form", () => {
    const enricher = new DDBMonsterFeatureEnricher({
      activityGenerator: null as unknown as TActivityGenerator,
    });
    enricher.monsterName = "Ogrémoch";
    enricher.name = "Illuminating Crystals";
    enricher.is2014 = true;
    enricher.ddbParser = { strippedHtml: "The crystals flare.", type: "legendary", actionData: {} } as any;
    enricher._getNameHint();
    expect(enricher._loadEnricherData()).toBeInstanceOf(MonsterEnrichers.Ogremoch.IlluminatingCrystals);
  });
});

describe("Zikzokrishka lair actions", () => {
  const LairActions = MonsterEnrichers.Zikzokrishka.LairActions;

  it("builds the lightning line as its own save", () => {
    const html = "<ul><li>Stones fall on one creature the test wyrm can see. The creature must succeed on a DC 15 Dexterity saving throw or take 7 (2d6) bludgeoning damage.</li>"
      + "<li>The test wyrm picks two points it can see and creates a 5-foot-wide line of lightning between them. The points must be within 40 feet of the wyrm and 40 feet of each other. Each creature in the line must succeed on a DC 15 Dexterity saving throw or take 7 (2d6) lightning damage.</li></ul>";
    const e = makeEnricherData(LairActions, {
      name: "Lair Actions",
      actions: null,
      ddbParser: { html, strippedHtml: html.replace(/<[^>]+>/g, " "), actionData: { damageParts: [] } },
    });
    const line = e.additionalActivities.find((a: IDDBAdditionalActivity) => a.init?.name === "Lightning Line");
    expect(line?.build).toMatchObject({
      saveOverride: { ability: ["dex"], dc: { formula: "15" } },
      onSave: "none",
      targetOverride: { template: { type: "line", size: "40", width: "5" } },
      rangeOverride: { value: "40" },
    });
    expect(line?.build?.damageParts?.[0]).toMatchObject({ number: 2, denomination: 6, types: ["lightning"] });
  });
});

describe("Hobgoblin War Mage Unhallowed Ground", () => {
  const UnhallowedGround = MonsterEnrichers.HobgoblinWarMage.UnhallowedGround;

  function build(text: string): InstanceType<typeof UnhallowedGround> {
    return makeEnricherData(UnhallowedGround, {
      name: "Unhallowed Ground (3rd-Level Spell; Concentration)",
      actions: null,
      ddbParser: { strippedHtml: text, actionData: { damageParts: [] } },
    });
  }

  it("places a square giving enemies inside it the vulnerability", () => {
    const e = build("The test adept picks a point within 30 feet of them. A 15-foot square of cold mist covers the ground there for up to 1 minute. Each enemy in that area is vulnerable to cold damage.");
    expect(e.type).toBe("utility");
    expect(e.activity?.data?.target).toMatchObject({ affects: { type: "enemy" }, template: { type: "square", size: "15" } });
    expect(e.activity?.data?.range).toMatchObject({ value: "30" });
    expect(e.activity?.data?.duration).toMatchObject({ value: "1", units: "minute", concentration: true });
    expect(e.activity?.data?.behaviors?.[0]).toMatchObject({ type: "applyActiveEffect", config: { effects: ["Unhallowed Ground"] } });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Unhallowed Ground", standalone: true });
    expect(effect.changes?.[0]).toMatchObject({ key: "system.traits.dv.value", value: "cold" });
  });

  it("leaves other wording to the parser", () => {
    const e = build("The test adept glows faintly.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.effects).toEqual([]);
  });
});
