/**
 * Behavioural tests for the once-per-turn opt-in AC5e damage bonuses on
 * character features, plus the Healer feat's inverse gate (native dnd5e 6 die
 * modifiers emitted only when AC5e is absent). Like MonsterGenericAc5eEnrichers.test.ts, these exist
 * because the audit harness runs module-free and cannot see ac5eOnly hints,
 * and a typo in a sandbox identifier or scale reference fails silently in
 * Foundry. The value strings are pinned verbatim.
 *
 * The vi.mock preamble is copied from GunslingerEnrichers.test.ts (see the
 * rationale there); ChangeHelper is real because it builds the output.
 */
// Healer reads AutoEffects.effectModules() to decide whether AC5e already covers the reroll
const effectModulesMock = vi.hoisted(() => ({ ac5eInstalled: false }));

const loggerMock = vi.hoisted(() => ({
  warn: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
  verbose: vi.fn(),
}));

vi.mock("../../../src/lib/_module", () => ({ logger: loggerMock, utils: { capitalize: (s: string) => s } }));
vi.mock("../../../src/parser/spells/CharacterSpellFactory", () => ({ default: class {} }));
vi.mock("../../../src/parser/spells/DDBSpell", () => ({ default: class {} }));
vi.mock("../../../src/parser/lib/_module", () => ({
  DDBDataUtils: {
    findSubClassByFeatureId: vi.fn(),
    classIdentifierName: (name: string) => name,
    getLimitedUses: vi.fn(),
  },
  DDBTemplateStrings: {
    parse: vi.fn((_ddb: any, _raw: any, text: string) => ({ text })),
  },
}));
vi.mock("../../../src/parser/enrichers/effects/_module", async () => ({
  AutoEffects: { effectModules: () => effectModulesMock },
  EnchantmentEffects: {},
  ChangeHelper: (await vi.importActual<any>("../../../src/parser/enrichers/effects/ChangeHelper")).default,
  BehaviorHelper: (await vi.importActual<typeof import("../../../src/parser/enrichers/effects/BehaviorHelper")>("../../../src/parser/enrichers/effects/BehaviorHelper")).default,
  EffectGenerator: {},
}));

import DivineStrike from "../../../src/parser/enrichers/class/cleric/DivineStrike";
import BlessedStrikes from "../../../src/parser/enrichers/class/cleric/BlessedStrikes";
import BlessedStrikesDivineStrike from "../../../src/parser/enrichers/class/cleric/BlessedStrikesDivineStrike";
import ElementalFuryPrimalStrike from "../../../src/parser/enrichers/class/druid/ElementalFuryPrimalStrike";
import SneakAttack from "../../../src/parser/enrichers/class/rogue/SneakAttack";
import DivineFury from "../../../src/parser/enrichers/class/barbarian/DivineFury";
import GiantsMight from "../../../src/parser/enrichers/class/fighter/GiantsMight";
import GeniesVessel from "../../../src/parser/enrichers/class/warlock/GeniesVessel";
import HuntersPrey from "../../../src/parser/enrichers/class/ranger/HuntersPrey";
import SlayersPrey from "../../../src/parser/enrichers/class/ranger/SlayersPrey";
import OmenOfDoom from "../../../src/parser/enrichers/class/ranger/OmenOfDoom";
import DreadfulStrikes from "../../../src/parser/enrichers/class/ranger/DreadfulStrikes";
import BodyOfTheAstralSelf from "../../../src/parser/enrichers/class/monk/BodyOfTheAstralSelf";
import ManifestBlowForgedHeart from "../../../src/parser/enrichers/class/monk/ManifestBlowForgedHeart";
import FavoredFoe from "../../../src/parser/enrichers/class/ranger/FavoredFoe";
import MonsterKill from "../../../src/parser/enrichers/class/fighter/MonsterKill";
import SchoolOfHardKnocks from "../../../src/parser/enrichers/class/pugilist/SchoolOfHardKnocks";
import CrownOfHorns from "../../../src/parser/enrichers/class/warlock/CrownOfHorns";
import ApexPredator from "../../../src/parser/enrichers/class/druid/ApexPredator";
import LunarForm from "../../../src/parser/enrichers/class/druid/LunarForm";
import OakAndThorn from "../../../src/parser/enrichers/class/druid/OakAndThorn";
import AgentOfOrder from "../../../src/parser/enrichers/feat/AgentOfOrder";
import Healer from "../../../src/parser/enrichers/feat/Healer";
import EldritchSmite from "../../../src/parser/enrichers/class/warlock/EldritchSmite";
import EldritchHeads from "../../../src/parser/enrichers/class/warlock/EldritchHeads";
import HandOfHarm from "../../../src/parser/enrichers/class/monk/HandOfHarm";
import ChromaticAffinity from "../../../src/parser/enrichers/class/cleric/ChromaticAffinity";
import AngelMask from "../../../src/parser/enrichers/class/bard/AngelMask";
import PowerSurge from "../../../src/parser/enrichers/class/wizard/PowerSurge";
import AggressiveDefense from "../../../src/parser/enrichers/class/fighter/AggressiveDefense";
import CelestialRevelation from "../../../src/parser/enrichers/trait/aasimar/CelestialRevelation";
import DivineSmite from "../../../src/parser/enrichers/class/paladin/DivineSmite";
import PaladinsSmite from "../../../src/parser/enrichers/class/paladin/PaladinsSmite";
import AshboundInitiate from "../../../src/parser/enrichers/feat/AshboundInitiate";
import StoneEyesPowerfulPetrification from "../../../src/parser/enrichers/feat/StoneEyesPowerfulPetrification";
import HewnForBattle from "../../../src/parser/enrichers/feat/HewnForBattle";
import GatekeeperInitiateProtectionAgainstAberrations from "../../../src/parser/enrichers/feat/GatekeeperInitiateProtectionAgainstAberrations";
import RodExpert from "../../../src/parser/enrichers/feat/RodExpert";
import StaffExpert from "../../../src/parser/enrichers/feat/StaffExpert";
import WandExpert from "../../../src/parser/enrichers/feat/WandExpert";
import Wandslinger from "../../../src/parser/enrichers/feat/Wandslinger";
import VitalSacrifice from "../../../src/parser/enrichers/feat/VitalSacrifice";
import CarefulCrafter from "../../../src/parser/enrichers/feat/CarefulCrafter";
import BanditCunning from "../../../src/parser/enrichers/feat/BanditCunning";
import SizeUpOpponent from "../../../src/parser/enrichers/feat/SizeUpOpponent";
import SpeechOfTheAncientBeasts from "../../../src/parser/enrichers/feat/SpeechOfTheAncientBeasts";
import DarkForDarkBusiness from "../../../src/parser/enrichers/feat/DarkForDarkBusiness";
import DragonSlayer from "../../../src/parser/enrichers/feat/DragonSlayer";
import SmallFolk from "../../../src/parser/enrichers/feat/SmallFolk";
import DwarfFriend from "../../../src/parser/enrichers/feat/DwarfFriend";
import GleamOfWrathDimLight from "../../../src/parser/enrichers/feat/GleamOfWrathDimLight";
import BarukKhazad from "../../../src/parser/enrichers/feat/BarukKhazad";
import FieldMedic from "../../../src/parser/enrichers/feat/FieldMedic";
import BoomerangExpert from "../../../src/parser/enrichers/feat/BoomerangExpert";
import NakudamasToxinBloodline from "../../../src/parser/enrichers/feat/NakudamasToxinBloodline";
import WetlandExplorer from "../../../src/parser/enrichers/feat/WetlandExplorer";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

// the core roll-mode helpers (advantageAbilitySaveChange etc.) read CONFIG.Dice.D20Roll.ADV_MODE
beforeAll(() => {
  installActivityConfigStubs();
});

type TEnricher = new (options: any) => any;

const BONUS_KEY = "flags.automated-conditions-5e.damage.bonus";

function ac5eChanges(Enricher: TEnricher, options: any = {}): any[] {
  const enricher = makeEnricherData(Enricher, { name: "Test", actions: null, ...options });
  return (enricher.effects as any[]).flatMap((hint: any) => (hint.ac5eChanges ?? []).map((c: any) => ({ hint, ...c })));
}

describe("2014 Divine Strike", () => {
  const withText = (description: string) => ({ ddbParser: { ddbDefinition: { description } } });

  it.each([
    ["<p>...deal an extra 1d8 fire damage to the target.</p>", ["fire"], "[fire]"],
    ["<p>...deal an extra 1d8 psychic damage to the target.</p>", ["psychic"], "[psychic]"],
    ["<p>...deal an extra 1d8 cold, fire, or lightning damage (your choice).</p>", ["cold", "fire", "lightning"], "[cold, fire, lightning]"],
    ["<p>...deal an extra 1d8 damage of the same type dealt by the weapon to the target.</p>", ["bludgeoning", "piercing", "slashing"], ""],
  ])("reads the domain damage type from %s", (description, types, flavor) => {
    const enricher = makeEnricherData(DivineStrike, { name: "Divine Strike", actions: null, is2014: true, ...withText(description) }) as any;
    const formula = "(1 + floor(@classes.cleric.levels / 14))d8";
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ types, custom: { enabled: true, formula } });
    const changes = ac5eChanges(DivineStrike, withText(description));
    expect(changes[0].value).toBe(`bonus=${formula}${flavor}; oncePerTurn; optin; actionType.mwak || actionType.rwak`);
  });
});

describe("Once-per-turn opt-in AC5e damage bonuses", () => {
  it.each([
    [BlessedStrikes, "bonus=1d8[radiant]; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [BlessedStrikesDivineStrike, "bonus=@scale.cleric.divine-strike[necrotic, radiant]; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [ElementalFuryPrimalStrike, "bonus=@scale.druid.elemental-fury[cold, fire, lightning, thunder]; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [DivineFury, "bonus=1d6[necrotic, radiant] + floor(@classes.barbarian.levels / 2); oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [GiantsMight, "bonus=1d6; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [SlayersPrey, "bonus=1d6; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [DreadfulStrikes, "bonus=@scale.fey-wanderer.dreadful-strikes[psychic]; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [BodyOfTheAstralSelf, "bonus=@scale.monk.die; oncePerTurn; optin; item.name.includes('Astral')"],
    [ManifestBlowForgedHeart, "bonus=@scale.monk.die; oncePerTurn; optin; item.name.includes('Unarmed')"],
    [FavoredFoe, "bonus=@scale.ranger.die; oncePerTurn; optin; hasAttack"],
    [CelestialRevelation, "bonus=@prof[necrotic, radiant]; oncePerTurn; optin"],
    [SchoolOfHardKnocks, "bonus=1d12; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [ApexPredator, "bonus=2d10[force]; oncePerTurn; optin"],
    [LunarForm, "bonus=2d10[radiant]; oncePerTurn; optin"],
    [OakAndThorn, "bonus=1d6[piercing]; oncePerTurn; optin; actionType.mwak"],
    // Tier 3: resource-consuming opt-ins (usesCount grammar)
    [AgentOfOrder, "bonus=1d8[force]; usesCount=Item.ddbimporter-self-identifier; oncePerTurn; optin; activity.name !== 'Agent of Order: Stasis Strike'"],
    [EldritchSmite, "bonus=(1 + @spells.pact.level)d8[force]; usesCount=spells.pact; oncePerTurn; optin; actionType.mwak || actionType.rwak"],
    [EldritchHeads, "bonus=(1 + @prof)[psychic]; usesCount=Item.ddbimporter-self-identifier; oncePerTurn; optin; hasAttack"],
    [HandOfHarm, "bonus=(@scale.monk.die + @abilities.wis.mod)[necrotic]; usesCount=Item.monks-focus; oncePerTurn; optin; item.name.includes('Unarmed')"],
    [ChromaticAffinity, "bonus=@classes.cleric.levels; usesCount=Item.ddbimporter-self-identifier; oncePerTurn; optin"],
    [AngelMask, "bonus=@scale.bard.inspiration[radiant]; usesCount=Item.bardic-inspiration; oncePerTurn; optin"],
    [PowerSurge, "bonus=floor(@classes.wizard.levels / 2)[force]; usesCount=Item.ddbimporter-self-identifier; oncePerTurn; optin; isSpell && item.classIdentifier === 'wizard'"],
    [AggressiveDefense, "bonus=(bonusScale); usesCount=hptemp,{min:1,max:floor(rollingActor.classes.fighter.levels / 2),step:1}; oncePerTurn; optin; actionType.mwak"],
  ] as [TEnricher, string][])("%o pins its opt-in bonus value", (Enricher, value) => {
    const changes = ac5eChanges(Enricher);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ key: BONUS_KEY, value, type: "ac5e" });
  });

  describe("Divine Smite spends a spell slot picked in the roll dialog", () => {
    const smiteDice = "((opponentActor.creatureType.includes('fiend') || opponentActor.creatureType.includes('undead'))";

    it("2014 caps the slot at 4th level and excludes unarmed strikes", () => {
      const changes = ac5eChanges(DivineSmite, { name: "Divine Smite", is2014: true });
      expect(changes).toHaveLength(1);
      expect(changes[0]).toMatchObject({ key: BONUS_KEY, type: "ac5e" });
      expect(changes[0].value).toBe(
        `bonus=${smiteDice} ? (2 + optinScale) : (1 + optinScale))d8[radiant]; usesCount=spell[slot,pact],{min:1,max:4,step:1};`
        + " name=Divine Smite; optinId=divine-smite; optin; actionType.mwak && !unarmed",
      );
      expect(changes[0].hint.ac5eOnly).toBe(true);
    });

    it("2014 gates the fiend or undead activity on the target being one", () => {
      const enricher = makeEnricherData(DivineSmite as TEnricher, { name: "Divine Smite", actions: null, is2014: true });
      expect(enricher.additionalActivities[0].overrides.midiUseCondition).toBe(`["fiend", "undead"].includes(raceOrType)`);
    });

    it("2024 Paladin's Smite offers a slot smite or its free use, once per turn on your turn", () => {
      const changes = ac5eChanges(PaladinsSmite, { name: "Paladin's Smite" });
      expect(changes.map((c) => c.value)).toEqual([
        `bonus=${smiteDice} ? (2 + optinScale) : (1 + optinScale))d8[radiant]; usesCount=spell[slot,pact],{min:1,max:9,step:1};`
        + " name=Divine Smite; optinId=divine-smite; oncePerTurn; optin; !optinSelected['divine-smite-free'] && actionType.mwak && (!combat.active || isTurn)",
        `bonus=${smiteDice} ? 3 : 2)d8[radiant]; usesCount=Item.paladins-smite;`
        + " name=Divine Smite (Paladin's Smite); optinId=divine-smite-free; oncePerTurn; optin; !optinSelected['divine-smite'] && actionType.mwak && (!combat.active || isTurn)",
      ]);
    });

    it("2024 Divine Smite feature leaves the automation to Paladin's Smite", () => {
      expect(ac5eChanges(DivineSmite, { name: "Divine Smite", is2014: false })).toHaveLength(0);
    });
  });

  it("Sneak Attack pins its condition including the nearby-ally fallback", () => {
    const changes = ac5eChanges(SneakAttack);
    expect(changes).toHaveLength(1);
    expect(changes[0].value).toBe(
      "bonus=@scale.rogue.sneak-attack; oncePerTurn; optin; (itemProperties.fin || actionType.rwak)"
      + " && (hasAdvantage || (!hasDisadvantage && checkNearby(opponentId, 'different', 5, {count: (distance <= 5 ? 2 : 1)})))",
    );
    expect(changes[0].hint.midiNever).toBe(true);
    expect(changes[0].hint.ac5eOnly).toBe(true);
  });

  it("Genie's Wrath types the bonus by patron and skips the base vessel", () => {
    for (const [patron, type] of [["Dao", "bludgeoning"], ["Djinni", "thunder"], ["Efreeti", "fire"], ["Marid", "cold"]]) {
      const changes = ac5eChanges(GeniesVessel, { ddbParser: { originalName: `Genie's Wrath (${patron})`, data: {} } });
      expect(changes).toHaveLength(1);
      expect(changes[0].value).toBe(`bonus=@prof[${type}]; oncePerTurn; optin; hasAttack`);
    }
    expect(ac5eChanges(GeniesVessel, { ddbParser: { originalName: "Genie's Vessel", data: {} } })).toHaveLength(0);
  });

  it("Colossus Slayer rides the choice-tracking effect with the HP condition", () => {
    const changes = ac5eChanges(HuntersPrey);
    expect(changes).toHaveLength(1);
    expect(changes[0].hint.name).toBe("Colossus Slayer");
    expect(changes[0].value).toBe(
      "bonus=1d8; oncePerTurn; optin; (actionType.mwak || actionType.rwak)"
      + " && opponentActor.attributes.hp.value < opponentActor.attributes.hp.max",
    );
  });

  it("Monster Kill gates on the listed creature types via the opponent creatureType array", () => {
    const changes = ac5eChanges(MonsterKill, { name: "Monster Kill" });
    expect(changes).toHaveLength(1);
    expect(changes[0].value).toBe(
      "bonus=1d10; oncePerTurn; optin; (actionType.mwak || actionType.rwak) && ("
      + "opponentActor.creatureType.includes('aberration') || opponentActor.creatureType.includes('dragon')"
      + " || opponentActor.creatureType.includes('fey') || opponentActor.creatureType.includes('fiend')"
      + " || opponentActor.creatureType.includes('monstrosity') || opponentActor.creatureType.includes('ooze')"
      + " || opponentActor.creatureType.includes('undead'))",
    );
  });

  it("Crown of Horns builds the form once, with activities applying its effects", () => {
    const enricher = makeEnricherData(CrownOfHorns as TEnricher, { name: "Crown of Horns", actions: null });
    expect(enricher.activity.name).toBe("Manifest Crown of Horns");
    expect(enricher.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "King of All: Enticement",
      "King of All: Wickedness",
      "King of All: Terror",
      "Spend Pact Slot to Restore Use",
    ]);
    // the restore activity refunds an item use while consuming a pact slot
    const restore = enricher.additionalActivities[3].build.consumptionOverride.targets;
    expect(restore).toEqual([
      { type: "itemUses", target: "", value: -1, scaling: { mode: "", formula: "" } },
      { type: "attribute", value: "1", target: "spells.pact.value" },
    ]);
    expect(enricher.clearAutoEffects).toBe(true);
    expect(enricher.override.uses.max).toBe("1");

    const effects = enricher.effects as any[];
    expect(effects.map((e) => [e.name, e.activityMatch])).toEqual([
      ["Crown of Horns: Dark Heart", "Manifest Crown of Horns"],
      ["King of All: Enticement", "King of All: Enticement"],
      ["King of All: Wickedness", "King of All: Wickedness"],
      ["King of All: Terror", "King of All: Terror"],
    ]);
    expect(effects[0].ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.damage.bonus",
      value: "bonus=1d8[necrotic]; oncePerTurn",
    });
    // Wickedness is native rule changes now, nothing AC5e-specific left on it
    expect(effects[2].ac5eChanges).toBeUndefined();
    expect(effects[2].changes.map((c: any) => [c.key, c.type, c.value])).toEqual([
      ["attack", "dnd5e.advantage", "-1"],
      ["check", "dnd5e.advantage", "-1"],
    ]);

    // the Dark Heart alias entry builds nothing
    const alias = makeEnricherData(CrownOfHorns as TEnricher, { name: "Dark Heart", actions: null });
    expect(alias.effects).toHaveLength(0);
    expect(alias.additionalActivities).toHaveLength(0);
    expect(alias.activity).toBeNull();
  });

  it("Favored Foe reads the Ranger's die scale and holds no scale of its own", () => {
    const enricher = makeEnricherData(FavoredFoe as TEnricher, { name: "Favored Foe", actions: null });
    const data = enricher.override.data;
    expect(data["system.identifier"]).toBe("favored-foe");
    // data.flags carries only the Ranger advancement root (pinned in ClassEnrichers.test.ts)
    expect(Object.keys(data).some((key) => key.startsWith("system.advancement"))).toBe(false);
    expect(enricher.additionalAdvancements ?? []).toHaveLength(0);
  });

  it("Omen of Doom grants origin-scoped bonus damage from the Doomed effect", () => {
    const changes = ac5eChanges(OmenOfDoom);
    expect(changes).toHaveLength(1);
    expect(changes[0].hint.name).toBe("Doomed");
    expect(changes[0]).toMatchObject({
      key: "flags.automated-conditions-5e.grants.damage.bonus",
      value: "bonus=1d6[necrotic]; oncePerTurn; effectOriginTokenId === tokenId && hasAttack",
    });
  });
});

describe("Frontiers of Eberron feat AC5e flags", () => {
  it.each([
    [AshboundInitiate, "flags.automated-conditions-5e.grants.attack.advantage", "effectOriginTokenId === tokenId"],
    [GatekeeperInitiateProtectionAgainstAberrations, "flags.automated-conditions-5e.save.bonus", "bonus=1d4; optin; opponentActor.creatureType.includes('aberration')"],
    [RodExpert, "flags.automated-conditions-5e.damage.modifier", "modifier=r<=2; optin; isCantrip"],
    [StaffExpert, "flags.automated-conditions-5e.damage.modifier", "modifier=r<=2; optin; isCantrip"],
    [WandExpert, "flags.automated-conditions-5e.attack.advantage", "optin; isSpell && combat.round === 1 && combat.turn < opponentActor.combatTurn"],
    [Wandslinger, "flags.automated-conditions-5e.save.modifyDC", "bonus=1; isCantrip"],
  ] as [TEnricher, string, string][])("%o pins its AC5e flag", (Enricher, key, value) => {
    const changes = ac5eChanges(Enricher);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ key, value, type: "ac5e" });
  });

  it("applies Arcane Enmity to the creature, ending at the end of the initiate's next turn", () => {
    const [change] = ac5eChanges(AshboundInitiate);
    expect(change.hint).toMatchObject({ activityMatch: "Arcane Enmity", options: { expiry: "sourceEnd" } });
    expect(change.hint.options.transfer).toBeUndefined();
  });

  it("offers Hewn for Battle's two Thickened Hide formulas from a rest activity, both unarmored only", () => {
    const enricher = makeEnricherData(HewnForBattle, { name: "Hewn for Battle", actions: null }) as any;
    expect(enricher.activity).toMatchObject({ name: "Thickened Hide", activationType: "shortRest", targetType: "self" });
    expect(enricher.activity.data.midiProperties).toEqual({ chooseEffects: true });
    // the long rest card only lists longRest activations, so a forward runs the same use there
    const [forward] = enricher.additionalActivities;
    expect(forward.init).toMatchObject({ name: "Thickened Hide (Long Rest)", type: "forward" });
    expect(forward.overrides).toMatchObject({ activationType: "longRest", data: { activity: { id: enricher.activity.id } } });
    expect(enricher.clearAutoEffects).toBe(true);
    const effects = enricher.effects as any[];
    expect(effects.map((e) => e.activityMatch)).toEqual(["Thickened Hide", "Thickened Hide"]);
    expect(effects.every((e) => e.options.expiry === "shortRest" && !e.options.transfer)).toBe(true);
    expect(effects.flatMap((e) => e.changes.map((c: any) => c.value))).toEqual([
      { formula: "14 + @abilities.dex.mod", armored: false },
      { formula: "18", armored: false },
    ]);
  });

  it("gives Stone Eyes a lasting Petrified activity outside Concentration", () => {
    const enricher = makeEnricherData(StoneEyesPowerfulPetrification, { name: "Powerful Petrification", actions: null }) as any;
    expect(enricher.activity.data.duration).toMatchObject({ units: "minute", concentration: true });
    const [permanent] = enricher.additionalActivities;
    expect(permanent.init.name).toBe("Permanent Petrification");
    expect(permanent.overrides.data.duration).toMatchObject({ units: "perm", concentration: false });
    const lasting = enricher.effects.find((e: any) => e.activityMatch === "Permanent Petrification");
    expect(lasting.statuses).toEqual(["Petrified"]);
    expect(lasting.options.durationSeconds).toBeNull();
  });
});

describe("Tal'Dorei Reborn Vital Sacrifice blood boons", () => {
  it("counts boons as feat uses, starting with none", () => {
    const enricher = makeEnricherData(VitalSacrifice, { name: "Vital Sacrifice", actions: null }) as any;
    expect(enricher.override.uses).toMatchObject({ max: "10", spent: 10, recovery: [{ period: "sr", type: "loseAll" }] });
    // DDB cannot hold the count, so a re-import keeps the Foundry one
    expect(enricher.override.retainUseSpent).toBe(true);
  });

  it("offers the attack and damage opt-ins only while a boon is held, never on the boon's own damage", () => {
    const self = "ddbimporter-self-identifier";
    const changes = ac5eChanges(VitalSacrifice);
    expect(changes.map((c) => [c.key, c.value])).toEqual([
      ["flags.automated-conditions-5e.attack.bonus", `bonus=1d6; optin; usesCount=Item.${self}; name=Blood Boon: Attack Roll`],
      ["flags.automated-conditions-5e.damage.bonus", `bonus=2d6[necrotic]; optin; usesCount=Item.${self}; name=Blood Boon: Necrotic Damage; !['Blood Boon', 'Blood Boon: Necrotic Damage'].includes(activity.name)`],
    ]);
    expect(changes[0].hint).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
  });
});

describe("Lairs of Etharis Careful Crafter", () => {
  it("offers crafting advantage as an opt-in on ability checks, which AC5e also applies to skill and tool checks", () => {
    const changes = ac5eChanges(CarefulCrafter);
    expect(changes.map((c) => [c.key, c.value])).toEqual([
      ["flags.automated-conditions-5e.check.advantage", "optin; name=Careful Crafter: Crafting Check; description=Roll with advantage when this check is made to craft an item."],
    ]);
    expect(changes[0].hint).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
  });
});

describe("Humblewood feat AC5e opt-ins", () => {
  it("Bandit Cunning adds the Intelligence modifier to a save and spends the feat's use", () => {
    const changes = ac5eChanges(BanditCunning);
    expect(changes.map((c) => [c.key, c.value])).toEqual([
      ["flags.automated-conditions-5e.save.bonus", "bonus=@abilities.int.mod; optin; usesCount=Item.ddbimporter-self-identifier; name=Sense for Danger"],
    ]);
    expect(changes[0].hint).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
  });

  it("Bandit Cunning's Size Up Opponent rolls Intelligence (Investigation) without spending the feat's use", () => {
    const enricher = makeEnricherData(SizeUpOpponent, { name: "Size Up Opponent", actions: null }) as any;
    expect(enricher.type).toBe("check");
    expect(enricher.activity).toMatchObject({
      id: "utilitySizUOfNe1",
      activationType: "action",
      targetType: "self",
      noConsumeTargets: true,
      data: { check: { ability: "int", associated: ["inv"], dc: { calculation: "", formula: "" } } },
    });
    expect(enricher.activity.addItemConsume).toBeUndefined();
  });

  it("Speech of the Ancient Beasts offers advantage on Charisma checks only", () => {
    const changes = ac5eChanges(SpeechOfTheAncientBeasts);
    expect(changes.map((c) => [c.key, c.value])).toEqual([
      ["flags.automated-conditions-5e.check.advantage", "optin; name=Speech of the Ancient Beasts: Great Beast; description=Advantage when the check is made against a Large or larger beast.; ability.cha"],
    ]);
    expect(changes[0].hint).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
  });
});

describe("LotR Roleplaying feat AC5e flags", () => {
  const values = (Enricher: TEnricher) => ac5eChanges(Enricher).map((c) => [c.key, c.value]);

  it("advantage virtues offer a d20 opt-in that spends the feat's use", () => {
    expect(values(DarkForDarkBusiness)).toEqual([
      ["flags.automated-conditions-5e.d20.advantage", "optin; usesCount=Item.ddbimporter-self-identifier; name=Dark for Dark Business; description=Advantage while you are in dim light, in darkness, or underground."],
    ]);
    expect(ac5eChanges(DarkForDarkBusiness)[0].hint).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
  });

  it("Dragon-Slayer reads the target's size, Small Folk the attacker's", () => {
    expect(values(DragonSlayer)).toEqual([
      ["flags.automated-conditions-5e.attack.advantage", "['lg', 'huge', 'grg'].includes(opponentActor.traits.size)"],
    ]);
    expect(values(SmallFolk)).toEqual([
      ["flags.automated-conditions-5e.grants.attack.noAdvantage", "['med', 'lg', 'huge', 'grg'].includes(rollingActor.traits.size) && !opponentActor.statuses.incapacitated"],
    ]);
  });

  it("Dwarf-Friend gates its Persuasion opt-in on the skill", () => {
    expect(values(DwarfFriend)).toEqual([
      ["flags.automated-conditions-5e.check.advantage", "optin; name=Dwarf-Friend: Dwarves; description=Advantage when persuading a Dwarf.; skill.per"],
    ]);
  });

  it("Gleam of Wrath enchants only the chosen melee weapon, with no AC5e flag on every melee attack", () => {
    const enricher = makeEnricherData(GleamOfWrathDimLight, { name: "Test", actions: null }) as any;
    expect(enricher.activity.data.restrictions).toMatchObject({ type: "weapon", categories: ["simpleM", "martialM"] });
    const [hint] = enricher.effects as any[];
    expect(hint).toMatchObject({ type: "enchant", activityMatch: "Gleam of Wrath (Dim Light)" });
    expect(hint.changes.map((c: any) => [c.key, c.value])).toContainEqual(["system.damage.base.types", "radiant"]);
    expect(values(GleamOfWrathDimLight)).toEqual([]);
  });

  it("Baruk Khazâd! grants advantage against the frightened", () => {
    expect(values(BarukKhazad)).toEqual([
      ["flags.automated-conditions-5e.grants.attack.advantage", "1"],
    ]);
  });
});

describe("Humblewood Tales Field Medic", () => {
  it("offers diagnosis advantage on Medicine, Arcana and Religion checks", () => {
    const changes = ac5eChanges(FieldMedic);
    expect(changes.map((c) => [c.key, c.value])).toEqual([
      ["flags.automated-conditions-5e.check.advantage", "optin; name=Field Medic: Diagnosis; description=Advantage when the check diagnoses a curse, disease, possession or affliction.; skill.med || skill.arc || skill.rel"],
    ]);
    expect(changes[0].hint).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
  });
});

describe("Obojima feat AC5e flags", () => {
  const values = (Enricher: TEnricher) => ac5eChanges(Enricher).map((c) => [c.key, c.value]);

  it("Boomerang Expert drops long-range disadvantage for both boomerang base weapons", () => {
    expect(values(BoomerangExpert)).toEqual([
      ["flags.automated-conditions-5e.range", "noLongDisadvantage; ['boomerang', 'boomerang(obojima)'].includes(item.type?.baseItem)"],
    ]);
  });

  it("Nakudama's Toxin Bloodline has advantage on saves that would poison", () => {
    expect(values(NakudamasToxinBloodline)).toEqual([
      ["flags.automated-conditions-5e.save.advantage", "riderStatuses.poisoned"],
    ]);
  });

  it("Wetland Explorer offers its three bonuses as opt-ins", () => {
    const changes = values(WetlandExplorer);
    expect(changes.map(([key]) => key)).toEqual([
      "flags.automated-conditions-5e.initiative.bonus",
      "flags.automated-conditions-5e.check.bonus",
      "flags.automated-conditions-5e.attack.bonus",
    ]);
    expect(changes.every(([, value]) => value.includes("optin"))).toBe(true);
    expect(changes[1][1]).toMatch(/skill\.ste \|\| skill\.sur$/);
  });
});

describe("Healer feat healing die rerolls", () => {
  afterEach(() => {
    effectModulesMock.ac5eInstalled = false;
  });

  function healingModifiers(is2014: boolean): (string[] | undefined)[] {
    const enricher = makeEnricherData(Healer, { name: "Healer", actions: null, is2014 });
    return (enricher.additionalActivities as any[]).map((a) => a.build.healingPart.modifiers);
  }

  it("bakes r1 onto every 2024 Battle Medic die when AC5e is absent", () => {
    expect(healingModifiers(false)).toEqual([["r1"], ["r1"], ["r1"], ["r1"], ["r1"]]);
  });

  it("leaves the dice alone when AC5e is installed, as its effect does the reroll", () => {
    effectModulesMock.ac5eInstalled = true;
    expect(healingModifiers(false)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  it("bakes no reroll onto the 2014 feat's Tend Creature heal", () => {
    expect(healingModifiers(true)).toEqual([undefined]);
  });
});
