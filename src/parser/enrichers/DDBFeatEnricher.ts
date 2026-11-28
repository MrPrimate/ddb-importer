import DDBEnricherFactoryMixin from "./mixins/DDBEnricherFactoryMixin";
import * as ClassEnrichers from "./class/_module";
import * as FeatEnrichers from "./feat/_module";
import * as GenericEnrichers from "./generic/_module";
import { utils } from "../../lib/_module";
import type DDBEnricherData from "./data/DDBEnricherData";

export default class DDBFeatEnricher extends DDBEnricherFactoryMixin {
  constructor({
    activityGenerator,
    notifier = null,
    fallbackEnricher = null,
  }: {
    activityGenerator: TActivityGenerator;
    notifier?: NotifierV1 | null;
    fallbackEnricher?: string | null;
  }) {
    super({
      activityGenerator,
      effectType: "feat",
      enricherType: "feat",
      fallbackEnricher,
      notifier,
      ddbActionType: "feat",
    });
  }

  _defaultNameLoader(): DDBEnricherData | null {
    if (!this.name) return null;
    const featName = utils.pascalCase(this.name);
    const Enricher = (FeatEnrichers as Record<string, EnricherConstructor | undefined>)[featName];
    if (!Enricher) {
      return null;
    }
    return new Enricher({
      ddbEnricher: this,
    });
  }

  override NAME_HINTS_2014: Record<string, string> = {};

  override NAME_HINTS: Record<string, string> = {
    // Metamagic Adept's picks are the Sorcerer's own metamagic documents
    "Metamagic - Twinned Spell": "MetamagicTwinnedSpell",
    // a barrel export named Actor would shadow the Foundry global
    "Actor": "ActorFeat",
    // the enricher is filed under a misspelt name
    "Aberrant Dragonmark": "AbberantDragonmark",
    // pascal-casing drops the circumflex, which would name the enricher BarukKhazd
    "Baruk Khazâd!": "BarukKhazad",
    // DDB's Heroes of Faerûn feat actions with names of their own
    "Flee, Fools!": "Boon of Terror",
    "Retaliate": "Zhentarim Tactics",
    // DDB's Astarion's Book of Hungers feat actions that change shape
    "Sanguine Feast": "Bloodlust",
    "Sun's Healing": "Light Bringer",
  };

  override NAME_HINT_INCLUDES: Record<string, string> = {
    "Metamagic:": "MetamagicGeneric",
    "Metamagic - ": "MetamagicGeneric",
    "Ritual Caster (": "Ritual Caster",
    "Strike of the Giants (": "Strike of the Giants",
    "Strike of the Giants:": "Strike of the Giants",
    "Greater Mark of ": "Greater Mark of",
    "Arcane Infiltrator (": "Arcane Infiltrator",
    "Familiar Friend (": "Familiar Friend",
    "Elemental Familiar (": "Elemental Familiar",
    "Warlike Familiar (": "Warlike Familiar",
    // DM play-along reprints of Arcana Unleashed feats carry a "(DMAU)" suffix, and DDB ships the
    // Adept feats once per spellcasting ability ("Conjuration Adept (Wisdom)")
    "Arcane Overload (": "Arcane Overload",
    "Abjuration Adept (": "Abjuration Adept",
    "Conjuration Adept (": "Conjuration Adept",
    "Divination Adept (": "Divination Adept",
    "Evocation Adept (": "Evocation Adept",
    "Necromancy Adept (": "Necromancy Adept",
    "Transmutation Adept (": "Transmutation Adept",
    // the 2014 feat definitions carry the damage type in the name
    "Elemental Adept (": "Elemental Adept",
    // a 2014 pick with a class spell list is named for the class
    "Spell Sniper (": "Spell Sniper",
    // DDB's Teleport and Familiar Reaction actions
    "Strixhaven Mascot (": "Strixhaven Mascot",
    // DDB's Chromatic Infusion and Reactive Resistance actions
    "Gift of the Chromatic Dragon:": "Gift of the Chromatic Dragon",
    // DDB's Dragonlance feat actions ("Knight of the Rose: Bolstering Rally")
    "Adept of the Black Robes:": "Adept of the Black Robes",
    "Adept of the White Robes:": "Adept of the White Robes",
    "Knight of the Crown:": "Knight of the Crown",
    "Knight of the Rose:": "Knight of the Rose",
    "Knight of the Sword:": "Knight of the Sword",
    // DDB's Hidden Ace actions
    "Cartomancer:": "Cartomancer",
    // DDB's Glory of the Giants feat actions ("Vigor of the Hill Giant: Bulwark")
    "Ember of the Fire Giant:": "Ember of the Fire Giant",
    "Fury of the Frost Giant:": "Fury of the Frost Giant",
    "Guile of the Cloud Giant:": "Guile of the Cloud Giant",
    "Keenness of the Stone Giant:": "Keenness of the Stone Giant",
    "Vigor of the Hill Giant:": "Vigor of the Hill Giant",
    // DDB's Planescape feat actions ("Baleful Scion: Grasp of Avarice")
    "Agent of Order:": "Agent of Order",
    "Baleful Scion:": "Baleful Scion",
    "Cohort of Chaos:": "Cohort of Chaos",
    "Planar Wanderer:": "Planar Wanderer",
    "Righteous Heritor:": "Righteous Heritor",
    // DDB's Zhentarim Tactics action ("Versatile Merc: Assign Expertise")
    "Versatile Merc:": "Zhentarim Tactics",
  };

  ENRICHERS: Record<string, EnricherConstructor> = {
    // NAME_HINTS targets: the default loader pascal-cases the feat NAME, so hinted files need a map entry
    "ActorFeat": FeatEnrichers.ActorFeat,
    "AbberantDragonmark": FeatEnrichers.AbberantDragonmark,
    "BarukKhazad": FeatEnrichers.BarukKhazad,
    "MetamagicGeneric": ClassEnrichers.Sorcerer.MetamagicGeneric,
    "MetamagicTwinnedSpell": ClassEnrichers.Sorcerer.MetamagicTwinnedSpell,
    None: GenericEnrichers.None,
    Generic: FeatEnrichers.Generic,
    "Unarmed Strike": GenericEnrichers.UnarmedStrike,
    "Greater Mark of": FeatEnrichers._GreaterMarkOf,
    "Arcane Infiltrator": FeatEnrichers.ArcaneInfiltrator,
    "Familiar Friend": FeatEnrichers.FamiliarFriend,
    "Elemental Familiar": FeatEnrichers.ElementalFamiliar,
    "Warlike Familiar": FeatEnrichers.WarlikeFamiliar,
    "Arcane Overload": FeatEnrichers.ArcaneOverload,
    "Abjuration Adept": FeatEnrichers.AbjurationAdept,
    "Conjuration Adept": FeatEnrichers.ConjurationAdept,
    "Divination Adept": FeatEnrichers.DivinationAdept,
    "Evocation Adept": FeatEnrichers.EvocationAdept,
    "Necromancy Adept": FeatEnrichers.NecromancyAdept,
    "Transmutation Adept": FeatEnrichers.TransmutationAdept,
    "Elemental Adept": FeatEnrichers.ElementalAdept,
    "Spell Sniper": FeatEnrichers.SpellSniper,
    "Strixhaven Mascot": FeatEnrichers.StrixhavenMascot,
    "Gift of the Chromatic Dragon": FeatEnrichers.GiftOfTheChromaticDragon,
    "Adept of the Black Robes": FeatEnrichers.AdeptOfTheBlackRobes,
    "Adept of the White Robes": FeatEnrichers.AdeptOfTheWhiteRobes,
    "Knight of the Crown": FeatEnrichers.KnightOfTheCrown,
    "Knight of the Rose": FeatEnrichers.KnightOfTheRose,
    "Knight of the Sword": FeatEnrichers.KnightOfTheSword,
    "Cartomancer": FeatEnrichers.Cartomancer,
    "Ember of the Fire Giant": FeatEnrichers.EmberOfTheFireGiant,
    "Fury of the Frost Giant": FeatEnrichers.FuryOfTheFrostGiant,
    "Guile of the Cloud Giant": FeatEnrichers.GuileOfTheCloudGiant,
    "Keenness of the Stone Giant": FeatEnrichers.KeennessOfTheStoneGiant,
    "Vigor of the Hill Giant": FeatEnrichers.VigorOfTheHillGiant,
    "Agent of Order": FeatEnrichers.AgentOfOrder,
    "Baleful Scion": FeatEnrichers.BalefulScion,
    "Cohort of Chaos": FeatEnrichers.CohortOfChaos,
    "Planar Wanderer": FeatEnrichers.PlanarWanderer,
    "Righteous Heritor": FeatEnrichers.RighteousHeritor,
    "Boon of Terror": FeatEnrichers.BoonOfTerror,
    "Zhentarim Tactics": FeatEnrichers.ZhentarimTactics,
    "Bloodlust": FeatEnrichers.Bloodlust,
    "Light Bringer": FeatEnrichers.LightBringer,
    "Greater Aberrant Mark": FeatEnrichers._GreaterMarkOf,
    "Epic Boon: Choose an Epic Boon feat": FeatEnrichers.EpicBoon,
    "Fighting Style: Interception": GenericEnrichers.FightingStyleInterception,
    "Interception": GenericEnrichers.FightingStyleInterception,
    "Fighting Style: Great Weapon Fighting": GenericEnrichers.FightingStyleGreatWeaponFighting,
    "Great Weapon Fighting": GenericEnrichers.FightingStyleGreatWeaponFighting,
    "Lucky": GenericEnrichers.Lucky,
    "Polearm Master - Bonus Attack": FeatEnrichers.PolearmMasterBonusAttack,
    "Pole Strike": FeatEnrichers.PolearmMasterBonusAttack,
    "Squire of Solamnia: Precise Strike": FeatEnrichers.SquireOfSolamniaPreciseStrike,
    "Metamagic Adept": FeatEnrichers.MetamagicAdept,
    "Ritual Caster": FeatEnrichers.RitualCaster,
    "Strike of the Giants": FeatEnrichers.StrikeOfTheGiants,
    "Martial Adept: Ambush": ClassEnrichers.Fighter.ManeuverAmbush,
    "Martial Adept: Bait and Switch": ClassEnrichers.Fighter.ManeuverBaitAndSwitch,
    "Martial Adept: Brace": ClassEnrichers.Fighter.ManeuverBrace,
    "Martial Adept: Commander's Strike": ClassEnrichers.Fighter.ManeuverCommandersStrike,
    "Martial Adept: Commanding Presence": ClassEnrichers.Fighter.ManeuverCommandingPresence,
    "Martial Adept: Disarming Attack (Str.)": ClassEnrichers.Fighter.ManeuverDisarmingAttack,
    "Martial Adept: Disarming Attack": ClassEnrichers.Fighter.ManeuverDisarmingAttack,
    "Martial Adept: Distracting Strike": ClassEnrichers.Fighter.ManeuverDistractingStrike,
    "Martial Adept: Evasive Footwork": ClassEnrichers.Fighter.ManeuverEvasiveFootwork,
    "Martial Adept: Feinting Attack": ClassEnrichers.Fighter.ManeuverFeintingAttack,
    "Martial Adept: Goading Attack (Str.)": ClassEnrichers.Fighter.ManeuverGoadingAttack,
    "Martial Adept: Goading Attack": ClassEnrichers.Fighter.ManeuverGoadingAttack,
    "Martial Adept: Grappling Strike": ClassEnrichers.Fighter.ManeuverGrapplingStrike,
    "Martial Adept: Lunging Attack": ClassEnrichers.Fighter.ManeuverLungingAttack,
    "Martial Adept: Lunging Dash": ClassEnrichers.Fighter.ManeuverLungingAttack,
    "Martial Adept: Maneuvering Attack": ClassEnrichers.Fighter.ManeuverManeuveringAttack,
    "Martial Adept: Menacing Attack (Str.)": ClassEnrichers.Fighter.ManeuverMenacingAttack,
    "Martial Adept: Menacing Attack": ClassEnrichers.Fighter.ManeuverMenacingAttack,
    "Martial Adept: Parry (Str.)": ClassEnrichers.Fighter.ManeuverParry,
    "Martial Adept: Parry": ClassEnrichers.Fighter.ManeuverParry,
    "Martial Adept: Precision Attack": ClassEnrichers.Fighter.ManeuverPrecisionAttack,
    "Martial Adept: Pushing Attack (Str.)": ClassEnrichers.Fighter.ManeuverPushingAttack,
    "Martial Adept: Pushing Attack": ClassEnrichers.Fighter.ManeuverPushingAttack,
    "Martial Adept: Quick Toss": ClassEnrichers.Fighter.ManeuverQuickToss,
    "Martial Adept: Rally": ClassEnrichers.Fighter.ManeuverRally,
    "Martial Adept: Riposte": ClassEnrichers.Fighter.ManeuverRiposte,
    "Martial Adept: Sweeping Attack": ClassEnrichers.Fighter.ManeuverSweepingAttack,
    "Martial Adept: Tactical Assessment": ClassEnrichers.Fighter.ManeuverTacticalAssessment,
    "Martial Adept: Trip Attack (Str.)": ClassEnrichers.Fighter.ManeuverTripAttack,
    "Martial Adept: Trip Attack": ClassEnrichers.Fighter.ManeuverTripAttack,
  };

  FALLBACK_ENRICHERS: Record<string, EnricherConstructor> = {
    Generic: FeatEnrichers.Generic,
  };
}
