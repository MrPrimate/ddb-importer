// @vitest-environment jsdom
/**
 * Shared-name monster generics: ability drains, spell reflection, taunts, the flung whirlwind,
 * aerial defense, bone blade, feline agility, the grasping limb option, the slime rider, victims
 * that rise under control, burning riders, stand-in exceptions, situational Disadvantage, sorcery
 * point pools and their options, a light whose radius the monster picks, a curled up spiny ball,
 * invisibility in shadow, dropping to 1 hit point instead of 0, and a condition given on a
 * successful save. All
 * wording is invented in the shape of the stat blocks; the real text is covered by the monsters
 * audit.
 */
import { setMockSettings } from "../../_setup/foundryMocks";
import ChangeHelper from "../../../src/parser/enrichers/effects/ChangeHelper";
import AbilityDrain from "../../../src/parser/enrichers/monster/Generic/AbilityDrain";
import SpellReflection from "../../../src/parser/enrichers/monster/Generic/SpellReflection";
import Taunt from "../../../src/parser/enrichers/monster/Generic/Taunt";
import Whirlwind from "../../../src/parser/enrichers/monster/Generic/Whirlwind";
import AerialDefense from "../../../src/parser/enrichers/monster/Generic/AerialDefense";
import BoneBlade from "../../../src/parser/enrichers/monster/Generic/BoneBlade";
import FelineAgility from "../../../src/parser/enrichers/monster/Generic/FelineAgility";
import GrappleConditions from "../../../src/parser/enrichers/monster/Generic/GrappleConditions";
import StatusRider from "../../../src/parser/enrichers/monster/Generic/StatusRider";
import RisesUnderControl from "../../../src/parser/enrichers/monster/Generic/RisesUnderControl";
import TransformsInto from "../../../src/parser/enrichers/monster/Generic/TransformsInto";
import BurningRider from "../../../src/parser/enrichers/monster/Generic/BurningRider";
import SummonCreatures from "../../../src/parser/enrichers/monster/Generic/SummonCreatures";
import SunlightSensitivity from "../../../src/parser/enrichers/monster/Generic/SunlightSensitivity";
import SorceryPoints from "../../../src/parser/enrichers/monster/Generic/SorceryPoints";
import MetamagicOption from "../../../src/parser/enrichers/monster/Generic/MetamagicOption";
import Illumination from "../../../src/parser/enrichers/monster/Generic/Illumination";
import CurlUp from "../../../src/parser/enrichers/monster/Generic/CurlUp";
import ShadowBlend from "../../../src/parser/enrichers/monster/Generic/ShadowBlend";
import RelentlessEndurance from "../../../src/parser/enrichers/monster/Generic/RelentlessEndurance";
import SaveSuccessCondition from "../../../src/parser/enrichers/monster/Generic/SaveSuccessCondition";
import TemporalStrike from "../../../src/parser/enrichers/monster/Generic/TemporalStrike";
import ThreeHeads from "../../../src/parser/enrichers/monster/Generic/ThreeHeads";
import Unyielding from "../../../src/parser/enrichers/monster/Generic/Unyielding";
import AversionOfFire from "../../../src/parser/enrichers/monster/Generic/AversionOfFire";
import HideAdvantage from "../../../src/parser/enrichers/monster/Generic/HideAdvantage";
import Displacement from "../../../src/parser/enrichers/monster/Generic/Displacement";
import EvilEye from "../../../src/parser/enrichers/monster/Generic/EvilEye";
import LimitedFlight from "../../../src/parser/enrichers/monster/Generic/LimitedFlight";
import InvisibleInWater from "../../../src/parser/enrichers/monster/Generic/InvisibleInWater";
import Elusive from "../../../src/parser/enrichers/monster/Generic/Elusive";
import SpellTurning from "../../../src/parser/enrichers/monster/Generic/SpellTurning";
import MountedAdept from "../../../src/parser/enrichers/monster/Generic/MountedAdept";
import ShadowSword from "../../../src/parser/enrichers/monster/Generic/ShadowSword";
import WhirlwindOfSand from "../../../src/parser/enrichers/monster/Generic/WhirlwindOfSand";
import Throw from "../../../src/parser/enrichers/monster/Generic/Throw";
import GrappleInstead from "../../../src/parser/enrichers/monster/Generic/GrappleInstead";
import Vigilant from "../../../src/parser/enrichers/monster/Generic/Vigilant";
import IntoxicatingTouch from "../../../src/parser/enrichers/monster/Generic/IntoxicatingTouch";
import SlayingLongbow from "../../../src/parser/enrichers/monster/Generic/SlayingLongbow";
import SaveOnHit from "../../../src/parser/enrichers/monster/Generic/SaveOnHit";
import TailSpike from "../../../src/parser/enrichers/monster/Generic/TailSpike";
import FormDamageType from "../../../src/parser/enrichers/monster/Generic/FormDamageType";
import WoundedFury from "../../../src/parser/enrichers/monster/Generic/WoundedFury";
import Panpipes from "../../../src/parser/enrichers/monster/Generic/Panpipes";
import CreatureTypeExtraDamage from "../../../src/parser/enrichers/monster/Generic/CreatureTypeExtraDamage";
import Greatsword from "../../../src/parser/enrichers/monster/VladimirHorngaard/Greatsword";
import SilveredWeapon from "../../../src/parser/enrichers/monster/Generic/SilveredWeapon";
import Disintegrate from "../../../src/parser/enrichers/monster/QuenthelBaenre/Disintegrate";
import CreateGreenSlime from "../../../src/parser/enrichers/monster/PuddingKing/CreateGreenSlime";
import Wounded from "../../../src/parser/enrichers/monster/GashTheGnoll/Wounded";
import ScimitarOfSpeed from "../../../src/parser/enrichers/monster/VilnTirin/ScimitarOfSpeed";
import BlackEarthRod from "../../../src/parser/enrichers/monster/Stonemelder/BlackEarthRod";
import SharktoothedLongsword from "../../../src/parser/enrichers/monster/CrushingWaveReaver/SharktoothedLongsword";
import FlamingWeapon from "../../../src/parser/enrichers/monster/EternalFlameGuardian/FlamingWeapon";
import GuidingWind from "../../../src/parser/enrichers/monster/HowlingHatredInitiate/GuidingWind";
import IlluminatingCrystals from "../../../src/parser/enrichers/monster/Ogremoch/IlluminatingCrystals";
import WaterToAcid from "../../../src/parser/enrichers/monster/Olhydra/WaterToAcid";
import FlameTongueGreatsword from "../../../src/parser/enrichers/monster/ChiefKarthaKaya/FlameTongueGreatsword";
import WindAura from "../../../src/parser/enrichers/monster/CloudGiantVariant/WindAura";
import DetectInvisibility from "../../../src/parser/enrichers/monster/Tressym/DetectInvisibility";
import PealOfThunder from "../../../src/parser/enrichers/monster/YanCBin/PealOfThunder";
import ReducedThreat from "../../../src/parser/enrichers/monster/Generic/ReducedThreat";
import MinimumArmorClass from "../../../src/parser/enrichers/monster/Generic/MinimumArmorClass";
import ThrownUrn from "../../../src/parser/enrichers/monster/ReducedthreatWight/ThrownUrn";
import AdhesiveBlossoms from "../../../src/parser/enrichers/monster/ThornSlinger/AdhesiveBlossoms";
import AquaticInvisibility from "../../../src/parser/enrichers/monster/Nereid/AquaticInvisibility";
import ArrowCatchingShield from "../../../src/parser/enrichers/monster/JarlGrugnur/ArrowCatchingShield";
import ChannelDivinityTurnUndead from "../../../src/parser/enrichers/monster/ErkyTimbers/ChannelDivinityTurnUndead";
import WaterLash from "../../../src/parser/enrichers/monster/Nereid/WaterLash";
import DrowningHypnosis from "../../../src/parser/enrichers/monster/Kelpie/DrowningHypnosis";
import Kiss from "../../../src/parser/enrichers/monster/Vargouille/Kiss";
import CorruptedCarrier from "../../../src/parser/enrichers/monster/OrcNurturedOneOfYurtrus/CorruptedCarrier";
import MaddeningFeast from "../../../src/parser/enrichers/monster/BheurHag/MaddeningFeast";
import DimensionalRift from "../../../src/parser/enrichers/monster/Boggle/DimensionalRift";
import Filament from "../../../src/parser/enrichers/monster/CaveFisher/Filament";
import AttractivePollen from "../../../src/parser/enrichers/monster/Mantrap/AttractivePollen";
import YellowMusk from "../../../src/parser/enrichers/monster/YellowMuskCreeper/YellowMusk";
import RingOfWinter from "../../../src/parser/enrichers/monster/ArtusCimber/RingOfWinter";
import ViolateCorpse from "../../../src/parser/enrichers/monster/Dybbuk/ViolateCorpse";
import DragonWings from "../../../src/parser/enrichers/monster/Zindar/DragonWings";
import InfernalCrossbow from "../../../src/parser/enrichers/monster/Orthon/InfernalCrossbow";
import InvokeCurse from "../../../src/parser/enrichers/monster/Acererak/InvokeCurse";
import QuiveringPalm from "../../../src/parser/enrichers/monster/Hlam/QuiveringPalm";
import Dragonborn from "../../../src/parser/enrichers/monster/Valetta/Dragonborn";
import Deformed from "../../../src/parser/enrichers/monster/DeformedDuergar/Deformed";
import ElementalGem from "../../../src/parser/enrichers/monster/KaevjaCynavern/ElementalGem";
import CloakOfShadows from "../../../src/parser/enrichers/monster/VictoroCassalanter/CloakOfShadows";
import ArcaneRecovery from "../../../src/parser/enrichers/monster/HalasterBlackcloak/ArcaneRecovery";
import YagnolothLifeLeech from "../../../src/parser/enrichers/monster/Yagnoloth/LifeLeech";
import TrackerLifeLeech from "../../../src/parser/enrichers/monster/SlitheringTracker/LifeLeech";
import PrimeSpeakersTrident from "../../../src/parser/enrichers/monster/Zegana/PrimeSpeakersTrident";
import EarthTremors from "../../../src/parser/enrichers/monster/Wurm/EarthTremors";
import GalvanicOvercast from "../../../src/parser/enrichers/monster/GalvanicBlastseeker/GalvanicOvercast";
import FormOfFireAndWater from "../../../src/parser/enrichers/monster/BlistercoilWeird/FormOfFireAndWater";
import BloodWitchDance from "../../../src/parser/enrichers/monster/BloodWitch/BloodWitchDance";
import BattlefieldInspiration from "../../../src/parser/enrichers/monster/BattleforceAngel/BattlefieldInspiration";
import FirstStrike from "../../../src/parser/enrichers/monster/Reckoner/FirstStrike";
import LocusOfTheFiremind from "../../../src/parser/enrichers/monster/NivMizzet/LocusOfTheFiremind";
import FeedOnTheCrowd from "../../../src/parser/enrichers/monster/MasterOfCruelties/FeedOnTheCrowd";
import VoiceOfLife from "../../../src/parser/enrichers/monster/Trostani/VoiceOfLife";
import MoltenForm from "../../../src/parser/enrichers/monster/CinderslagElemental/MoltenForm";
import ForcedObedience from "../../../src/parser/enrichers/monster/ObzedatGhost/ForcedObedience";
import FeyPresence from "../../../src/parser/enrichers/monster/MaryGreymalkin/FeyPresence";
import FragileBones from "../../../src/parser/enrichers/monster/OozeFolk/FragileBones";
import IndependentTentacles from "../../../src/parser/enrichers/monster/ClockworkKraken/IndependentTentacles";
import NotDeadYet from "../../../src/parser/enrichers/monster/DonJonRaskin/NotDeadYet";
import CargoHauler from "../../../src/parser/enrichers/monster/PirateBosun/CargoHauler";
import FadingEyesight from "../../../src/parser/enrichers/monster/Sauriv/FadingEyesight";
import EyeOfCorruption from "../../../src/parser/enrichers/monster/MrDory/EyeOfCorruption";
import LightOfSekolah from "../../../src/parser/enrichers/monster/SahuaginDeepDiver/LightOfSekolah";
import Roooooglog from "../../../src/parser/enrichers/monster/BullywugCroaker/Roooooglog";
import CroakedDecree from "../../../src/parser/enrichers/monster/BullywugRoyal/CroakedDecree";
import WarpShadow from "../../../src/parser/enrichers/monster/MonstrousPeryton/WarpShadow";
import FallingApart from "../../../src/parser/enrichers/monster/SkeletalJuggernaut/FallingApart";
import CurseCrossReference from "../../../src/parser/enrichers/monster/Generic/CurseCrossReference";
import CheckSaveAdvantage from "../../../src/parser/enrichers/monster/Generic/CheckSaveAdvantage";
import DealingWithOnyx from "../../../src/parser/enrichers/monster/Onyx/DealingWithOnyx";
import RelativeSize from "../../../src/parser/enrichers/monster/Onyx/RelativeSize";
import ClockworkBehir from "../../../src/parser/enrichers/monster/ClockworkBehir/ClockworkBehir";
import HotOilSpray from "../../../src/parser/enrichers/monster/KegRobot/HotOilSpray";
import AuraOfTerror from "../../../src/parser/enrichers/monster/BlackGauntletOfBane/AuraOfTerror";
import TrumpetOfBlasting from "../../../src/parser/enrichers/monster/Hollyphant/TrumpetOfBlasting";
import VoiceOfCommand from "../../../src/parser/enrichers/monster/IronConsul/VoiceOfCommand";
import Matalotok from "../../../src/parser/enrichers/monster/ArchdukeZarielOfAvernus/Matalotok";
import KostchtchieMatalotok from "../../../src/parser/enrichers/monster/Kostchtchie/Matalotok";
import HandOfVecna from "../../../src/parser/enrichers/monster/ArkhanTheCruel/HandOfVecna";
import ShroudSelf from "../../../src/parser/enrichers/monster/ReaperOfBhaal/ShroudSelf";
import AbilitySaveAdvantage from "../../../src/parser/enrichers/monster/Generic/AbilitySaveAdvantage";
import MonsterViciousMockery from "../../../src/parser/enrichers/monster/Generic/ViciousMockery";
import MasterOfMagic from "../../../src/parser/enrichers/monster/SulKhatesh/MasterOfMagic";
import MaddeningSecrets from "../../../src/parser/enrichers/monster/SulKhatesh/MaddeningSecrets";
import WhirlwindOfWeapons from "../../../src/parser/enrichers/monster/RakTulkhesh/WhirlwindOfWeapons";
import MartialProwess from "../../../src/parser/enrichers/monster/ZakyaRakshasa/MartialProwess";
import CommandAlly from "../../../src/parser/enrichers/monster/Generic/CommandAlly";
import ArcaneCataclysm from "../../../src/parser/enrichers/monster/SulKhatesh/ArcaneCataclysm";
import SpawnedMeleeWeapon from "../../../src/parser/enrichers/monster/RakTulkhesh/SpawnedMeleeWeapon";
import BloodBoilingHex from "../../../src/parser/enrichers/monster/Mite/BloodBoilingHex";
import BalmOfTheSummerCourt from "../../../src/parser/enrichers/monster/Amble/BalmOfTheSummerCourt";
import EarthPhasing from "../../../src/parser/enrichers/monster/Khargra/EarthPhasing";
import InformationOverload from "../../../src/parser/enrichers/monster/Moghadam/InformationOverload";
import UpToTargets from "../../../src/parser/enrichers/monster/Generic/UpToTargets";
import UmberleesWake from "../../../src/parser/enrichers/monster/GarShatterkeelNoncore/UmberleesWake";
import EyeOfFlame from "../../../src/parser/enrichers/monster/EyeOfFearAndFlame/EyeOfFlame";
import AlchemicalHomunculus from "../../../src/parser/enrichers/monster/Thessalar/AlchemicalHomunculus";
import BarbedHide from "../../../src/parser/enrichers/monster/Generic/BarbedHide";
import SwordOfFathoms from "../../../src/parser/enrichers/monster/SahuaginWarlockOfUkotoaVariant/SwordOfFathoms";
import TailRay from "../../../src/parser/enrichers/monster/AeorianAbsorber/TailRay";
import CrystalSpores from "../../../src/parser/enrichers/monster/CoreSpawnEmissary/CrystalSpores";
import PsychedelicOrb from "../../../src/parser/enrichers/monster/CoreSpawnSeer/PsychedelicOrb";
import FlamesOfAkros from "../../../src/parser/enrichers/monster/ColossusOfAkros/FlamesOfAkros";
import BreathOfHopelessness from "../../../src/parser/enrichers/monster/EaterOfHope/BreathOfHopelessness";
import UnderworldBolt from "../../../src/parser/enrichers/monster/ReturnedKakomantis/UnderworldBolt";
import ReturnToNyx from "../../../src/parser/enrichers/monster/ArchonOfFallingStars/ReturnToNyx";
import TentacleGrasp from "../../../src/parser/enrichers/monster/Tromokratis/TentacleGrasp";
import CoralGrowth from "../../../src/parser/enrichers/monster/Tromokratis/CoralGrowth";
import Amphora from "../../../src/parser/enrichers/monster/BrokenKingAntigonos/Amphora";
import ArmorOfSpiders from "../../../src/parser/enrichers/monster/Arasta/ArmorOfSpiders";
import NumbingClaws from "../../../src/parser/enrichers/monster/Hythonia/NumbingClaws";
import RadiantRebirth from "../../../src/parser/enrichers/monster/ArchonOfFallingStars/RadiantRebirth";
import EnthrallingPerformance from "../../../src/parser/enrichers/monster/SatyrReveler/EnthrallingPerformance";
import DecrepitState from "../../../src/parser/enrichers/monster/BrokenKingAntigonos/DecrepitState";
import BanishingRebuke from "../../../src/parser/enrichers/monster/Avarice/BanishingRebuke";
import IceStasis from "../../../src/parser/enrichers/monster/AurilSecondForm/IceStasis";
import BlindingLight from "../../../src/parser/enrichers/monster/ColdlightWalker/BlindingLight";
import MalevolentPresence from "../../../src/parser/enrichers/monster/ChardalynDragon/MalevolentPresence";
import MenacingBlows from "../../../src/parser/enrichers/monster/GunvaldHalraggson/MenacingBlows";
import Headless from "../../../src/parser/enrichers/monster/HeadlessIronGolem/Headless";
import IntensifyAura from "../../../src/parser/enrichers/monster/AurilThirdForm/IntensifyAura";
import BlizzardVeil from "../../../src/parser/enrichers/monster/AurilThirdForm/BlizzardVeil";
import ChimericWeaselCreation from "../../../src/parser/enrichers/monster/ChimericWeasel/ChimericCreation";
import MagicResistantConstruction from "../../../src/parser/enrichers/monster/MightyServantOfLeuko/MagicResistantConstruction";
import WindHowl from "../../../src/parser/enrichers/monster/CloudGiantGhost/WindHowl";
import Sapphire from "../../../src/parser/enrichers/monster/SapphireSentinel/Sapphire";
import ShadowStrikes from "../../../src/parser/enrichers/monster/NintraSiotta/ShadowStrikes";
import FireStorm from "../../../src/parser/enrichers/monster/LichenLich/FireStorm";
import GoodParent from "../../../src/parser/enrichers/monster/Skitterwidget/GoodParent";
import SupremeMockery from "../../../src/parser/enrichers/monster/ArrantQuill/SupremeMockery";
import MidiEffects from "../../../src/parser/enrichers/effects/MidiEffects";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";
import type _MonsterFeatureSupport from "../../../src/parser/enrichers/monster/Generic/_MonsterFeatureSupport";

beforeEach(() => setMockSettings({}));

beforeAll(() => installActivityConfigStubs());

function feature<T extends _MonsterFeatureSupport>(
  Enricher: new (options: ConstructorParameters<typeof AbilityDrain>[0]) => T,
  name: string,
  text: string,
  parser: Record<string, unknown> = {},
): T {
  const e = makeEnricherData(Enricher, {
    name,
    actions: null,
    ddbParser: { strippedHtml: text, actionData: { damageParts: [] }, ...parser },
  });
  e.document = { system: { activities: {} }, effects: [] };
  return e;
}

const keys = (effect: IDDBEffectHint) => [
  ...(effect.changes ?? []),
  ...(effect.midiChanges ?? []),
  ...(effect.ac5eChanges ?? []),
].map((change) => change.key);

describe("AbilityDrain", () => {
  const SHADOW = "Hit: 9 (2d6 + 2) necrotic damage, and the target's Strength score is reduced by 1d4. The target dies if this reduces its Strength to 0. Otherwise, the reduction lasts until the target finishes a short or long rest.";

  it("matches the drain wording by text", () => {
    expect(AbilityDrain.matches(SHADOW)).toBe(true);
    expect(AbilityDrain.matches("its Wisdom score decreases by 2")).toBe(true);
    expect(AbilityDrain.matches("Hit: 9 (2d6 + 2) necrotic damage.")).toBe(false);
  });

  it("rolls the reduction and builds one effect per amount, ending on a short rest", () => {
    const e = feature(AbilityDrain, "Strength Drain", SHADOW);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "STR Score -1d4", id: "ddbAbilityDrainS", type: "utility" });
    expect(extra.build?.rollOverride).toMatchObject({ formula: "1d4" });
    expect(e.effects.map((effect) => effect.name)).toEqual(["STR Score -1", "STR Score -2", "STR Score -3", "STR Score -4"]);
    expect(e.effects[2].changes?.[0]).toMatchObject({ key: "system.abilities.str.value", value: "-3" });
    expect(e.effects.every((effect) => effect.options?.expiry === "shortRest" && effect.activityMatch === "STR Score -1d4")).toBe(true);
    expect(e.keepParsedActivities).toBe(true);
    // the feature's own conditions stay off the roll that picks a reduction
    expect(extra.overrides).toMatchObject({ noConsumeTargets: true, namedEffectsOnly: true });
  });

  it("reads 'until it finishes a Short or Long Rest' as the short rest expiry", () => {
    const e = feature(AbilityDrain, "Proboscis", "Hit: 14 (4d6) Psychic damage. Its Intelligence score is reduced by 1d4 until it finishes a Short or Long Rest.");
    expect(e.effects.every((effect) => effect.options?.expiry === "shortRest")).toBe(true);
  });

  it("makes a fixed reduction one effect with no roll and no rest when none is given", () => {
    const e = feature(AbilityDrain, "Mind Sip", "The target's Intelligence score is reduced by 2.");
    expect(e.additionalActivities[0].build?.rollOverride).toBeUndefined();
    expect(e.effects.map((effect) => [effect.name, effect.options?.expiry])).toEqual([["INT Score -2", null]]);
  });
});

describe("SpellReflection", () => {
  it("aims a redirect at one creature in the range it names, with no area", () => {
    const e = feature(SpellReflection, "Spell Reflection", "If the test eye succeeds on a saving throw against a spell, the eye can choose another creature (including the spellcaster) it can see within 30 feet of it. The spell targets the chosen creature instead.");
    expect(e.activity?.data?.range).toMatchObject({ override: true, value: "30", units: "ft" });
    expect(e.activity?.data?.target?.affects).toMatchObject({ type: "creature", count: "1" });
    expect(e.activity?.data?.target?.template?.type).toBe("");
    expect(e.activity?.activationCondition).toBe("Succeeds on a saving throw against a spell, or a spell attack misses it");
  });

  it("keeps a trigger limited to spells that target only the creature", () => {
    const e = feature(SpellReflection, "Spell Reflection", "Trigger: The test flower succeeds on its save against a spell that targets only the test flower and doesn't have an area of effect, or a spell attack misses it. Response: The test flower chooses a creature it can see within 30 feet as the spell's new target.");
    expect(e.activity?.activationCondition).toBe("Succeeds on a saving throw against a spell that targets only it and has no area of effect, or a spell attack misses it");
  });

  it("gives a burst of the triggering spell's type every damage type", () => {
    const e = feature(SpellReflection, "Spell Reflection", "Each creature within 10 feet of the test blob must take 11 (2d10) damage of the type dealt to the blob by the triggering spell.");
    expect(e.activity?.removeDamageParts).toBe(true);
    expect(e.activity?.damageParts?.[0]).toMatchObject({ number: 2, denomination: 10 });
    expect((e.activity?.damageParts?.[0]?.types ?? []).length).toBeGreaterThan(10);
  });

  it("leaves a reflection that is its own save alone", () => {
    const e = feature(SpellReflection, "Spell Reflection", "Each creature within 30 feet of it must make a DC 15 Dexterity saving throw.", { isSave: true });
    expect(e.activity).toBeNull();
  });
});

describe("Taunt", () => {
  it("imposes the named disadvantages until the start of the taunter's next turn, as a bonus action", () => {
    const e = feature(Taunt, "Taunt", "The test jester can use a bonus action to target one creature it can see within 30 feet of it. If the target can hear it, the target must succeed on a DC 13 Charisma saving throw or have disadvantage on ability checks, attack rolls, and saving throws until the start of the jester's next turn.");
    expect(e.activity).toEqual({ activationType: "bonus", overrideActivation: true });
    const [effect] = e.effects;
    expect(effect.options?.expiry).toBe("sourceStart");
    // the attack rule, then a check and a save mode for each of the six abilities
    expect(keys(effect)).toHaveLength(13);
  });

  it("ends an attack-only taunt at the end of the target's own next turn, keeping the action", () => {
    const e = feature(Taunt, "Taunt", "The test kobold shouts at a creature it can see within 60 feet of itself. The target must succeed on a DC 12 Wisdom saving throw or have disadvantage on attack rolls until the end of its next turn.");
    expect(e.activity).toBeNull();
    const [effect] = e.effects;
    expect(effect.options?.expiry).toBe("targetEnd");
    expect(keys(effect)).toHaveLength(1);
  });
});

describe("Whirlwind", () => {
  const FLUNG = "Each creature in the test vortex's space must make a DC 13 Strength saving throw. On a failure, a target takes 15 (3d8 + 2) bludgeoning damage and is flung up 20 feet away from the vortex in a random direction and knocked prone. If a thrown target strikes an object, such as a wall or floor, the target takes 3 (1d6) bludgeoning damage for every 10 feet it was thrown. If the target is thrown at another creature, that creature must succeed on a DC 13 Dexterity saving throw or take the same damage and be knocked prone.";

  it("keeps the save's own damage and splits the surface strike and the struck creature's save", () => {
    const e = feature(Whirlwind, "Whirlwind (Recharge 4-6)", FLUNG);
    expect(e.activity).toMatchObject({ removeDamageParts: true, damageParts: [{ number: 3, denomination: 8 }] });
    const [surface, struck] = e.additionalActivities ?? [];
    expect(surface?.init).toMatchObject({ name: "Flung Into a Surface", type: "damage" });
    // a die per 10 feet: one at the base, the scaling picks the distance up to the 20 feet flung
    expect(surface?.build?.damageParts).toEqual([expect.objectContaining({
      number: 1, denomination: 6, types: ["bludgeoning"], scaling: expect.objectContaining({ mode: "whole", number: 1 }),
    })]);
    expect(surface?.overrides).toMatchObject({ addConsumptionScalingMax: "2", noeffect: true });
    expect(struck?.init).toMatchObject({ name: "Struck by a Flung Creature", type: "save" });
    // "the same damage" is the collision's, scaled by the distance flung as the surface strike is
    expect(struck?.build?.damageParts).toEqual([expect.objectContaining({
      number: 1, denomination: 6, types: ["bludgeoning"], scaling: expect.objectContaining({ mode: "whole", number: 1 }),
    })]);
    expect(struck?.overrides).toMatchObject({ noConsumeTargets: true, addConsumptionScalingMax: "2" });
    expect(struck?.build?.onSave).toBe("none");
    expect(struck?.overrides?.noeffect).toBeUndefined();
  });

  it("keeps the StatusRider prone on a wording that flings no one", () => {
    const e = feature(Whirlwind, "Whirlwind", "Strength Saving Throw: DC 13, one Medium or smaller creature in the test vortex's space. Failure: 24 (4d10 + 2) Thunder damage, and the target is pushed up to 20 feet straight away from the vortex and has the Prone condition.");
    expect(e.additionalActivities ?? []).toEqual([]);
    expect(e.effects.map((effect) => effect.statuses)).toEqual([["Prone"]]);
  });
});

describe("AerialDefense", () => {
  it.each([
    "As long as the test glider is falling, gliding, or jumping, attacks made against it have disadvantage.",
    "Creatures who attack Test Glider while he is falling, gliding, or jumping have disadvantage on their attack roll.",
  ])("ships the grant as a disabled transfer toggle: %s", (text) => {
    const [effect] = feature(AerialDefense, "Aerial Defense", text).effects;
    expect(effect.options).toMatchObject({ transfer: true, disabled: true });
    expect(keys(effect)).toEqual(["flags.midi-qol.grants.disadvantage.attack.all", "flags.automated-conditions-5e.grants.attack.disadvantage"]);
  });
});

describe("BoneBlade", () => {
  const LIMB = "The test horror's limb ends in a blade made of bone, which deals slashing damage instead of bludgeoning damage. In addition, it scores a critical hit on a roll of 19 or 20 and rolls the damage dice of a crit three times, instead of twice.";

  it("sets the threshold and one more set of the Limbs dice on the actor, with no activity", () => {
    const e = feature(BoneBlade, "Bone Blade", LIMB, {
      ddbMonster: { source: { actionsDescription: "<p><strong>Limbs.</strong> Melee Weapon Attack: +8 to hit, reach 5 ft., one target. Hit: 21 (3d10 + 5) bludgeoning damage.</p>" } },
    });
    expect(e.stopDefaultActivity).toBe(true);
    expect(e.type).toBe("none");
    // one limb option of several: the GM enables it on a horror that has bone blades
    expect(e.effects[0].options).toMatchObject({ transfer: true, disabled: true });
    expect(e.effects[0].changes?.map((change) => [change.key, change.value])).toEqual([
      ["flags.dnd5e.weaponCriticalThreshold", "19"],
      ["flags.dnd5e.meleeCriticalDamageDice", "3"],
    ]);
  });

  it("leaves an attack of the same name alone", () => {
    const e = feature(BoneBlade, "Bone Blade", "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) slashing damage.", { isAttack: true });
    expect(e.stopDefaultActivity).toBe(false);
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("FelineAgility", () => {
  it("doubles speed until the end of the turn from a self utility", () => {
    const e = feature(FelineAgility, "Feline Agility", "When the test cat moves on its turn in combat, it can double its speed until the end of the turn. Once it uses this trait, the cat can't use it again until it moves 0 feet on one of its turns.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetSelf: true, activationType: "special" });
    expect(e.effects[0].options?.expiry).toBe("turnEnd");
  });

  it("leaves the passive fall wording alone", () => {
    const e = feature(FelineAgility, "Feline Agility", "When the test cat falls and doesn't have the Incapacitated condition, it always lands on its feet.");
    expect([e.type, e.activity, e.effects]).toEqual([null, null, []]);
  });
});

describe("GrappleConditions on a grasping limb", () => {
  it("makes a limb option a utility used on the limb's hit, carrying Grappled", () => {
    const e = feature(GrappleConditions, "Grasping Tentacle", "The test horror's limb is a grasping tentacle. When the horror hits a creature with this limb, the creature is also grappled (escape DC 16). The limb can have only one creature grappled at a time.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ activationType: "special" });
    expect(e.effects).toEqual([expect.objectContaining({ statuses: ["Grappled"], activityTypesMatch: ["utility"] })]);
  });

  it("reads Restrained while Grappled on an attack", () => {
    const e = feature(GrappleConditions, "Grasping Tentacle", "Hit: 11 (1d8 + 6) Bludgeoning damage. If the target is a Medium or smaller creature, it has the Grappled condition (escape DC 18). While Grappled the target has the Restrained condition.");
    expect(e.type).toBeNull();
    expect(e.effects[0].statuses).toEqual(["Grappled", "Restrained"]);
  });
});

describe("StatusRider Corrupting Touch", () => {
  it("poisons a slimed target and leaves other touches alone", () => {
    const slimed = feature(StatusRider, "Corrupting Touch (Costs 2 Actions)", "Hit: 21 (4d6 + 7) poison damage, and the target is slimed. Until the slime is scraped off with an action, the target is poisoned.", { isAttack: true });
    expect(slimed.effects.map((effect) => [effect.name, effect.statuses])).toEqual([["Corrupting Touch: Slimed", ["Poisoned"]]]);
    const plain = feature(StatusRider, "Corrupting Touch", "Hit: 7 (1d8 + 3) Necrotic damage.", { isAttack: true });
    expect(plain.effects).toEqual([]);
  });
});

describe("TransformsInto", () => {
  it("summons the creature a slain target transforms into, and not the monster's own shape change", () => {
    const text = "Constitution Saving Throw: DC 12, one creature within 5 feet that has 0 Hit Points. Failure: The target dies. One hour later, the target transforms into a Test Slime Drone, unless it is restored to life first.";
    expect(TransformsInto.matches(text)).toBe(true);
    expect(TransformsInto.matches("The test naga transforms into a Medium snake or back into its true form.")).toBe(false);
    const e = feature(TransformsInto, "Transformation", text);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Become Test Slime Drone", type: "summon" });
    expect(extra.build?.activationOverride?.condition).toBe("Failure: The target dies. One hour later, the target transforms into a Test Slime Drone, unless it is restored to life first.");
    expect((extra.overrides?.data as Partial<I5eSummonActivity>).profiles).toMatchObject([{ name: "Test Slime Drone", count: "1" }]);
  });

  it("keeps a linked creature's DDB id", () => {
    const text = "Failure: The target dies. One hour later, the target transforms into a Test Slime Drone.";
    const html = text.replace("Test Slime Drone", `<a href="https://www.dndbeyond.com/monsters/321-test-slime-drone">Test Slime Drone</a>`);
    const e = feature(TransformsInto, "Transformation", text, { html });
    expect(e.rise).toMatchObject({ name: "Test Slime Drone", ddbId: 321 });
  });
});

describe("RisesUnderControl", () => {
  const CURSE = "Hit: 6 (1d8 + 2) Piercing damage. Constitution Saving Throw: DC 12. Failure: The target is cursed. If the cursed target drops to 0 Hit Points, it instead becomes a Wereowl under the DM's control and has 10 Hit Points.";

  it("summons what the victim becomes beside the parsed attack", () => {
    expect(RisesUnderControl.matches(CURSE)).toBe(true);
    const e = feature(RisesUnderControl, "Talons", CURSE, { ddbMonster: { name: "Wereowl" } });
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Become Wereowl", type: "summon" });
    expect(extra.build?.activationOverride).toMatchObject({
      type: "special",
      condition: "If the cursed target drops to 0 Hit Points, it instead becomes a Wereowl under the DM's control and has 10 Hit Points.",
    });
    expect((extra.overrides?.data as Partial<I5eSummonActivity>).profiles).toMatchObject([{ name: "Wereowl", count: "1" }]);
    expect(e.keepParsedActivities).toBe(true);
  });

  it("names a risen creature after it, without its book", () => {
    const e = feature(RisesUnderControl, "Bite", "Hit: 7 (2d6) Necrotic damage. A Humanoid slain by this bite rises the following dusk as a crypt spawn (KQ);crypt spawn under the ghast lord's control.");
    expect(e.additionalActivities[0].init?.name).toBe("Crypt Spawn Rises");
    expect((e.additionalActivities[0].overrides?.data as Partial<I5eSummonActivity>).profiles).toMatchObject([{ name: "Crypt Spawn (KQ)" }]);
  });

  it("quotes a linked creature by its label, not the link residue", () => {
    const text = "Hit: 7 (2d6) Necrotic damage. A Humanoid slain by this bite rises the following dusk as a vampire spawn under the count's control.";
    const html = text.replace("vampire spawn", `<a href="https://www.dndbeyond.com/monsters/123-vampire-spawn">vampire spawn</a>`);
    const e = feature(RisesUnderControl, "Bite", text, { html });
    expect(e.rise).toMatchObject({ name: "Vampire Spawn", ddbId: 123, sentence: "A Humanoid slain by this bite rises the following dusk as a vampire spawn under the count's control." });
  });

  it("summons each creature a victim can rise as, with its own condition", () => {
    const e = feature(RisesUnderControl, "Rot", "The disease festers. If a Humanoid dies of the rot, it rises 1 minute later as a mire zombie under the bogwight's control. If a Large Giant dies of the rot, it rises 1 minute later as a mire brute under the bogwight's control.");
    expect(e.additionalActivities.map((extra) => extra.init?.name)).toEqual(["Mire Zombie Rises", "Mire Brute Rises"]);
    expect(e.additionalActivities[1].build?.activationOverride?.condition).toBe("If a Large Giant dies of the rot, it rises 1 minute later as a mire brute under the bogwight's control.");
    expect((e.additionalActivities[1].overrides?.data as Partial<I5eSummonActivity>).profiles).toMatchObject([{ name: "Mire Brute" }]);
    expect(e.riseCreatures.map((creature) => creature.name)).toEqual(["Mire Zombie", "Mire Brute"]);
  });

  it("keeps an ability drain's rise beside its reduction", () => {
    const e = feature(AbilityDrain, "Shade Touch", "Hit: 9 (2d6 + 2) Necrotic damage, and the target's Strength score is reduced by 1d4. A Humanoid slain by this attack rises 24 hours later as a gloom shade under the vampire's control.");
    expect(e.additionalActivities.map((extra) => extra.init?.name)).toEqual(["STR Score -1d4", "Gloom Shade Rises"]);
  });
});

describe("RisesUnderControl raise-only uses", () => {
  const RAISE = "The test wight points at a fresh corpse; it targets one corpse within 15 feet of it. The corpse rises as a Shade at the wight's side. The shade is under the wight's control.";

  it("makes the summon the use itself when the text targets a corpse and rolls nothing", () => {
    const e = feature(RisesUnderControl, "Raise Shade", RAISE, { type: "action" });
    expect(e.raisesOnly).toBe(true);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Shade Rises", type: "summon" });
    expect(extra.build?.activationOverride).toMatchObject({ type: "action", condition: "" });
    expect(extra.build?.rangeOverride).toMatchObject({ value: "15", units: "ft" });
  });

  it("reaches as far as the use, or where the creature appears when the use gives no reach", () => {
    const text = "The test wight targets one dead soldier within 30 feet of it. It rises as a Shade on open ground within 5 feet. The shade is under the wight's control.";
    expect(feature(RisesUnderControl, "Raise Shade", text, { type: "action" }).additionalActivities[0].build?.rangeOverride).toMatchObject({ value: "30" });
    const placed = "The test wight targets one dead soldier it can see; allies within 60 feet hear a chime. It rises as a Shade on open ground within 5 feet. The shade is under the wight's control.";
    expect(feature(RisesUnderControl, "Raise Shade", placed, { type: "action" }).additionalActivities[0].build?.rangeOverride).toMatchObject({ value: "5" });
  });

  it("spends the feature's uses when it has any", () => {
    const e = makeEnricherData(RisesUnderControl, {
      name: "Raise Shade",
      actions: null,
      data: { system: { uses: { max: "1", recovery: [{ period: "day", type: "recoverAll" }] } } },
      ddbParser: { strippedHtml: RAISE, actionData: { damageParts: [] }, type: "action" },
    });
    e.document = { system: { activities: {} }, effects: [] };
    const [extra] = e.additionalActivities;
    expect(extra.overrides?.addItemConsume).toBe(true);
    expect(extra.overrides?.noConsumeTargets).toBeUndefined();
    expect(feature(RisesUnderControl, "Raise Shade", RAISE, { type: "action" }).additionalActivities[0].overrides?.noConsumeTargets).toBe(true);
  });

  it("keeps the parser's utility on a legendary printing, which carries the action cost", async () => {
    const e = feature(RisesUnderControl, "Raise Shade", RAISE, { type: "legendary" });
    expect(e.raisesOnly).toBe(false);
    expect(e.additionalActivities[0].build?.activationOverride?.type).toBe("special");
    const utility = { type: "utility", activation: { type: "legendary", value: 2, condition: "" } };
    e.document = { system: { activities: { utility } }, effects: [] };
    await e.cleanup();
    expect(e.document.system.activities.utility).toEqual(utility);
  });

  it("gives the summon the reaction's trigger when the utility goes", async () => {
    const e = feature(RisesUnderControl, "Raise Shade", RAISE, { type: "reaction" });
    expect(e.raisesOnly).toBe(true);
    e.document = {
      system: {
        activities: {
          utility: { type: "utility", activation: { type: "reaction", condition: "A lantern goes out" } },
          summon: { type: "summon", activation: { type: "reaction", condition: "" }, profiles: [] },
        },
      },
      effects: [],
    };
    await e.cleanup();
    expect(Object.keys(e.document.system.activities)).toEqual(["summon"]);
    expect(e.document.system.activities.summon.activation.condition).toBe("A lantern goes out");
  });

  it("keeps a rise after a hit as a special follow-up", () => {
    const text = "Hit: 7 (2d4 + 2) Bludgeoning damage. If the target dies, its head rises as a Grinning Skull in the space of its corpse. The skull is under the test knight's control.";
    const e = feature(RisesUnderControl, "Head Blade", text, { type: "action" });
    expect(e.raisesOnly).toBe(false);
    expect(e.additionalActivities[0].init?.name).toBe("Grinning Skull Rises");
    expect(e.additionalActivities[0].build?.activationOverride?.type).toBe("special");
  });
});

describe("TemporalStrike", () => {
  const AGING = "The test clockmaker winds back a creature it can see, which must make a DC 12 Constitution saving throw or age 4 (1d8) decades. Until a wish undoes it, the withered creature has disadvantage on attack rolls, ability checks, and saving throws that use Strength and Dexterity.";

  it("rebuilds the aged effect from the abilities the text names", () => {
    const e = feature(TemporalStrike, "Temporal Strike", AGING);
    expect(e.clearAutoEffects).toBe(true);
    const [effect] = e.effects;
    expect(effect.name).toBe("Temporal Strike: Aged");
    expect(effect.options?.description).toContain("<p>Until a wish undoes it, the withered creature has disadvantage");
    expect(keys(effect)).toEqual([
      "system.abilities.str.attack.roll.mode", "system.abilities.str.check.roll.mode", "system.abilities.str.save.roll.mode",
      "system.abilities.dex.attack.roll.mode", "system.abilities.dex.check.roll.mode", "system.abilities.dex.save.roll.mode",
    ]);
  });

  it("leaves a strike that ages nothing to the parser", () => {
    const e = feature(TemporalStrike, "Temporal Strike", "Hit: 9 (2d6 + 2) psychic damage. The target must succeed on a DC 14 Wisdom saving throw or vanish until the end of its next turn.");
    expect(e.clearAutoEffects).toBe(false);
    expect(e.effects).toEqual([]);
  });
});

describe("ThreeHeads", () => {
  // a save-advantage trait, not a _MonsterFeatureSupport one, so it is built directly
  const heads = (text: string) => makeEnricherData(ThreeHeads, { name: "Three Heads", actions: null, ddbParser: { strippedHtml: text } });

  it("reads the conditions and senses its text names", () => {
    const e = heads("Three Heads. The test hound has advantage on Wisdom (Perception) checks and on saving throws against being charmed, stunned, and knocked unconscious.");
    expect(e.saveAdvantageStatuses).toEqual(["charmed", "stunned", "unconscious"]);
    expect(e.effects.map((effect) => effect.name)).toEqual(["Three Heads", "Three Heads: Senses"]);
  });

  it("adds concentration advantage without condition saves", () => {
    const e = heads("Three Heads. Its spare heads keep watch, so the test ettin rolls with advantage on Wisdom (Perception) checks; its other head keeps chanting, giving it advantage on saving throws made to maintain concentration.");
    expect(e.saveAdvantageStatuses).toEqual([]);
    expect(keys(e.effects[0])).toEqual(["system.skills.prc.roll.mode", "system.attributes.concentration.roll.mode"]);
  });

  it("drops only the threshold the parser read as damage", async () => {
    const e = heads("Three Heads. Whenever the test hydra takes 30 damage or more in a single turn, one of its heads is severed and it takes 30 psychic damage.");
    const part = (types: string[]) => ({ number: null, denomination: null, bonus: "30", types });
    e.document = {
      system: {
        activities: {
          threshold: { type: "damage", damage: { parts: [part([])] } },
          mixed: { type: "damage", damage: { parts: [part([]), part(["psychic"])] } },
        },
      },
      effects: [],
    };
    await e.cleanup();
    const activities = e.document.system.activities;
    expect(Object.keys(activities)).toEqual(["mixed"]);
    expect(activities.mixed.damage.parts.map((p: { types: string[] }) => p.types)).toEqual([["psychic"]]);
  });
});

describe("Unyielding", () => {
  it("keeps no status effect on the reaction", () => {
    const e = makeEnricherData(Unyielding, { name: "Unyielding", actions: null, ddbParser: { strippedHtml: "Failure: The test guard stays put and does not gain the Prone condition." } });
    expect(e.clearAutoEffects).toBe(true);
  });

  it("clears a Prone the text denies", () => {
    expect(feature(Unyielding, "Unyielding", "When the test guard is pushed, it can't be knocked prone.").clearAutoEffects).toBe(true);
  });

  it("keeps a Prone the reaction gives", () => {
    expect(feature(Unyielding, "Unyielding", "When the test guard is pushed, it is not moved, and the pusher has the Prone condition.").clearAutoEffects).toBe(false);
    expect(feature(Unyielding, "Unyielding", "When the test guard is pushed, it isn't moved and falls prone.").clearAutoEffects).toBe(false);
    expect(feature(Unyielding, "Unyielding", "When the test guard is pushed, it isn't moved but falls prone.").clearAutoEffects).toBe(false);
  });
});

describe("AversionOfFire", () => {
  it("applies disadvantage to the monster on a special use when the damage lands", () => {
    const e = feature(AversionOfFire, "Aversion of Fire", "Each time the test scarecrow takes cold damage, it has disadvantage on attack rolls and ability checks for 1 minute.");
    expect(e.activity).toMatchObject({ targetSelf: true, activationType: "special", activationCondition: "Takes cold damage" });
    const [effect] = e.effects;
    expect(keys(effect)).toHaveLength(7);
    expect(keys(effect)[0]).toBe("system.rolls.attack.mode");
  });

  it("reads a named monster's pronoun", () => {
    const e = feature(AversionOfFire, "Aversion of Fire", "Whenever Testa takes acid damage, she has disadvantage on attack rolls and ability checks until the start of her next turn.");
    expect(e.trigger?.damageType).toBe("acid");
    expect(e.effects).toHaveLength(1);
  });

  it("adds nothing to another trait of the same name", () => {
    expect(feature(AversionOfFire, "Aversion of Fire", "The test golem avoids open flames.").effects).toEqual([]);
  });
});

describe("HideAdvantage", () => {
  const SKIN = "The test lizard has advantage on Dexterity (Stealth) checks made to hide.";

  it("is a standing effect on a trait", () => {
    const [effect] = feature(HideAdvantage, "Chameleon Skin", SKIN, { type: "special" }).effects;
    expect(effect.options?.transfer).toBe(true);
    expect(keys(effect)).toEqual(["system.skills.ste.roll.mode"]);
  });

  it("is applied by the use on a bonus action printing", () => {
    const [effect] = feature(HideAdvantage, "Chameleon Carapace", SKIN, { type: "bonus" }).effects;
    expect(effect.options?.transfer).toBe(false);
    expect(effect.activityTypesMatch).toEqual(["utility"]);
  });

  it("targets the monster itself on a use", () => {
    expect(feature(HideAdvantage, "Chameleon Carapace", SKIN, { type: "bonus" }).activity).toMatchObject({ targetSelf: true });
    expect(feature(HideAdvantage, "Chameleon Skin", SKIN, { type: "special" }).activity).toBeNull();
  });
});

describe("Displacement for Blurred Form", () => {
  it("reads 'are made with disadvantage' and gates on a near attacker", () => {
    const e = feature(Displacement, "Blurred Form", "While the test haze drifts, attack rolls against it are made with disadvantage unless the attacker is within 20 feet of it.");
    expect(e.grantsDisadvantage).toBe(true);
    expect(e.clearAutoEffects).toBe(true);
    expect(e.ac5eValue).toBe("!opponentActor.statuses.incapacitated && (distance || 0) > 20; name=Blurred Form");
    expect(e.midiValue).toBe("getDistance(workflow.rangeDetails?.attackingToken ?? workflow.token, workflow.targets.tokens[0]) > 20");
    expect(feature(Displacement, "Displacement", "Attack rolls against the test cat have disadvantage.").midiValue).toBe("1");
  });

  it("leaves the holder's own attack suppressing it to the GM, with no Incapacitated gate", () => {
    const e = feature(Displacement, "Test Ward", "Attack rolls against the test fiend have Disadvantage. If the test fiend makes an attack roll, this trait is suppressed until the end of its next turn.");
    expect(e.ac5eValue).toBe("name=Test Ward");
    expect(e.effects[0].options?.description).toBe("Attack rolls against this creature have Disadvantage. Disable this effect by hand when this creature makes an attack roll, until the end of its next turn.");
  });
});

describe("EvilEye", () => {
  it("blinds the caster on its own special use when the target succeeds", () => {
    const e = feature(EvilEye, "Evil Eye", "The test seer fixes a creature within 10 feet of it with a stare. If the target succeeds on its first save, the test seer is blinded for 1 minute.", { ddbMonster: { name: "Test Seer" } });
    expect(e.clearAutoEffects).toBe(true);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Evil Eye: Blinded", type: "utility" });
    expect(extra.build?.targetOverride?.affects?.type).toBe("self");
    expect(extra.build?.activationOverride).toMatchObject({ type: "special" });
    expect(extra.build?.activationOverride?.condition).toBeTruthy();
    expect(extra.overrides?.noeffect).toBe(false);
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Evil Eye: Blinded", activityMatch: "Evil Eye: Blinded", statuses: ["Blinded"] });
    expect(effect.options?.durationSeconds).toBe(60);
  });

  it("leaves the blindness of the target or anyone else to the parser", () => {
    for (const subject of ["the target", "it", "one of its allies", "a nearby raven", "the test seer's apprentice"]) {
      const e = feature(EvilEye, "Evil Eye", `The test seer stares at a creature. If the target succeeds on its first save, ${subject} is blinded for 1 minute.`, { ddbMonster: { name: "Test Seer" } });
      expect(e.clearAutoEffects).toBe(false);
      expect(e.additionalActivities).toEqual([]);
    }
  });

  it("leaves another Evil Eye to the parser", () => {
    const e = feature(EvilEye, "Evil Eye", "The test giant glares at a creature within 30 feet of it, which must make a DC 12 Charisma saving throw, taking 9 (2d8) psychic damage on a failure.");
    expect(e.clearAutoEffects).toBe(false);
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

describe("LimitedFlight", () => {
  it("gives a flying speed until the end of the turn on a bonus action", () => {
    const e = feature(LimitedFlight, "Limited Flight", "Wings unfurl: the test acolyte can use a bonus action to gain a flying speed of 20 feet until the end of its turn.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetSelf: true, activationType: "bonus" });
    const [effect] = e.effects;
    expect(effect.changes?.[0]).toMatchObject({ key: "system.attributes.movement.speeds.fly", value: "20" });
    // the turn edge alone ends it: a counted duration would outlast a turn change inside a round
    expect(effect.options).toMatchObject({ expiry: "turnEnd", durationSeconds: null });
  });

  it("leaves a limit on an existing flying speed as text", () => {
    expect(feature(LimitedFlight, "Limited Flight", "The test wurm tires after flying for 2 minutes and must land.").effects).toEqual([]);
  });
});

describe("InvisibleInWater", () => {
  const water = (text: string) => makeEnricherData(InvisibleInWater, { name: "Invisible in Water", actions: null, ddbParser: { strippedHtml: text } });

  it("is a disabled Invisible toggle", () => {
    const [effect] = water("The test eel is invisible while fully immersed in water.").effects;
    expect(effect).toMatchObject({ statuses: ["Invisible"], options: { transfer: true, disabled: true } });
    expect(water("The test eel has the Invisible condition while fully immersed in brine.").effects).toHaveLength(1);
    expect(water("The test eel swims quickly.").effects).toEqual([]);
  });
});

describe("Elusive", () => {
  const elusive = (text: string) => makeEnricherData(Elusive, { name: "Elusive", actions: null, ddbParser: { strippedHtml: text } });

  it("suppresses an attacker's advantage while the holder is not incapacitated", () => {
    const [effect] = elusive("Attackers find the test spy hard to pin down: no attack roll has advantage against it unless it is incapacitated.").effects;
    expect(effect.ac5eOnly).toBe(true);
    expect(effect.ac5eChanges?.[0]).toMatchObject({
      key: "flags.automated-conditions-5e.grants.attack.noAdvantage",
      value: "!opponentActor.statuses.incapacitated; name=Elusive",
    });
  });

  it("reads the \"while she isn't incapacitated\" wording, and an ungated denial", () => {
    expect(elusive("No attack roll can have advantage against the test scout while she isn't incapacitated.").effects[0].ac5eChanges?.[0].value)
      .toBe("!opponentActor.statuses.incapacitated; name=Elusive");
    expect(elusive("No attack roll has advantage against the test scout.").effects[0].ac5eChanges?.[0].value).toBe("true; name=Elusive");
  });

  it("protects only the holder, never a creature it carries or guards", () => {
    expect(Elusive.matches("No attack roll can have advantage against its rider while the test mount moves.")).toBe(false);
    expect(Elusive.matches("No attack roll has advantage against allies within 10 feet of the test banner.")).toBe(false);
    expect(Elusive.matches("No attack roll has advantage against the test mount's rider while it moves.")).toBe(false);
    expect(Elusive.matches("The test mount's rider has advantage on ability checks and saving throws made to avoid or escape a grapple.")).toBe(false);
    expect(Elusive.matches("No attack roll can have advantage against her while she isn't incapacitated.")).toBe(true);
  });

  it("protects the holder it names, past a sentence about someone else", () => {
    const named = (text: string) => makeEnricherData(Elusive, { name: "Elusive", actions: null, ddbParser: { strippedHtml: text, ddbMonster: { name: "Test Familiar" } } });
    expect(named("No attack roll has advantage against the summoner.").effects).toEqual([]);
    expect(named("No attack roll has advantage against the test familiar's apprentice.").effects).toEqual([]);
    const [effect] = named("No attack roll has advantage against its rider. No attack roll has advantage against the test familiar unless it is incapacitated.").effects;
    expect(effect.ac5eChanges?.[0].value).toBe("!opponentActor.statuses.incapacitated; name=Elusive");
  });

  it("reads the subject after an opening clause", () => {
    expect(elusive("While in its lair, the test drake has advantage on ability checks and saving throws made to avoid or escape an effect that would grapple it.").saveAdvantageStatuses).toEqual(["grappled"]);
  });

  it("keeps both effects when the text has both wordings", () => {
    const e = elusive("No attack roll has advantage against the test scout. The test scout has advantage on ability checks and saving throws made to avoid or escape an effect that would restrain it.");
    expect(e.effects.map((effect) => effect.ac5eChanges?.[0].key)).toEqual([
      "flags.automated-conditions-5e.grants.attack.noAdvantage",
      expect.stringContaining("flags.automated-conditions-5e"),
    ]);
    expect(e.effects[1].ac5eChanges?.[0].value).toBe("riderStatuses.restrained");
  });

  it("reads the escaped conditions from the escape clause alone", () => {
    const e = elusive("The test drake has advantage on ability checks and saving throws made to avoid or escape an effect that would grapple it. Its tail can restrain prey.");
    expect(e.saveAdvantageStatuses).toEqual(["grappled"]);
  });

  it("gives save advantage against the grapple and restraint it escapes", () => {
    const e = elusive("The test drake has advantage on ability checks and saving throws made to avoid or escape an effect that would grapple or restrain it.");
    expect(e.saveAdvantageStatuses).toEqual(["grappled", "restrained"]);
    expect(e.effects[0].ac5eChanges?.[0].value).toBe("riderStatuses.grappled || riderStatuses.restrained");
  });
});

describe("SpellTurning", () => {
  const turning = (text: string) => makeEnricherData(SpellTurning, { name: "Spell Turning", actions: null, ddbParser: { strippedHtml: text } });

  it("gives AC5e save advantage against a spell with no area", () => {
    const [effect] = turning("The test lynx has advantage on saving throws against any spell that targets only the lynx (not an area).").effects;
    expect(effect.ac5eOnly).toBe(true);
    expect(effect.ac5eChanges?.[0]).toMatchObject({
      key: "flags.automated-conditions-5e.save.advantage",
      value: "isSpell && !isAoE && !(targets?.length > 1); name=Spell Turning",
    });
    expect(turning("The test lynx has advantage on a saving throw against any spell that targets only the lynx.").effects).toHaveLength(1);
    expect(turning("The test lynx reflects light.").effects).toEqual([]);
  });
});

describe("MountedAdept", () => {
  const adept = (text: string) => makeEnricherData(MountedAdept, { name: "Mounted Adept", actions: null, ddbParser: { strippedHtml: text } });

  it("is a disabled Dexterity save advantage toggle", () => {
    const [effect] = adept("While the test knight is mounted, it and its steed have advantage on Dexterity saving throws.").effects;
    expect(effect).toMatchObject({ name: "Mounted Adept: Mounted", options: { transfer: true, disabled: true } });
    expect(effect.changes?.[0]).toMatchObject({ key: "system.abilities.dex.save.roll.mode", value: "1" });
    expect(adept("The test knight rides well.").effects).toEqual([]);
  });
});

describe("Throw", () => {
  it("drops the area from a throw to a landing space", () => {
    const e = feature(Throw, "Throw", "The test ogre throws a creature it holds to an unoccupied space within 20 feet of it. Dexterity Saving Throw: DC 15, the thrown creature and any creature where it lands.");
    expect(e.activity).toMatchObject({ noTemplate: true, data: { target: { override: true, affects: { type: "creature", count: "" } } } });
    expect(e.additionalActivities ?? []).toEqual([]);
  });

  it("scales a per-distance collision on one roll shared by the thrown and the struck creature", () => {
    const text = "The test wrestler throws one creature it is grappling up to 20 feet. If it hits a creature, the thrown target takes 2 (1d4) bludgeoning damage for every 5 feet it was thrown. A creature hit by the thrown target must succeed on a DC 12 Dexterity saving throw or take the same amount of damage and fall prone.";
    const e = feature(Throw, "Throw", text);
    expect(e.activity).toMatchObject({ removeDamageParts: true, addConsumptionScalingMax: "4" });
    expect(e.activity?.activationCondition).toContain("one step per 5 feet, up to 20 feet; a throw under 5 feet deals no damage");
    expect(e.activity?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 4, types: ["bludgeoning"], scaling: { mode: "whole", number: 1 } });
    expect(e.additionalActivities ?? []).toEqual([]);
    expect(e.riders.map((rider) => rider.name)).toEqual(["Prone"]);
  });

  it("keeps the collision off a save that does not share its roll", () => {
    const e = feature(Throw, "Throw", "The test wrestler throws a crate up to 20 feet, and the crate takes 2 (1d4) bludgeoning damage for every 5 feet it was thrown. Each creature within 10 feet of the wrestler must succeed on a DC 12 Wisdom saving throw or be frightened.");
    expect(e.collision).toBeNull();
  });
});

describe("GrappleInstead", () => {
  it("grapples on its own use when the hit grapples instead of dealing damage", () => {
    expect(GrappleInstead.matches("Hit: 7 (1d8 + 3) bludgeoning damage. Instead of dealing damage, the test ghoul can grapple the target (escape DC 14).")).toBe(true);
    expect(GrappleInstead.matches("Hit: 7 (1d8 + 3) bludgeoning damage, and the target is grappled (escape DC 14).")).toBe(false);
    const e = feature(GrappleInstead, "Slam", "Hit: 7 (1d8 + 3) bludgeoning damage. Instead of dealing damage, the test ghoul can grapple the target (escape DC 14).");
    const [grapple] = e.additionalActivities;
    expect(grapple.init).toMatchObject({ name: "Grapple Instead", type: "utility" });
    expect(grapple.overrides?.noeffect).toBe(false);
    expect(e.effects[0]).toMatchObject({ name: "Slam: Grappled", activityMatch: "Grapple Instead", statuses: ["Grappled"] });
  });

  it("gives a Claws taken by Grapple Conditions the same use", () => {
    const e = feature(GrappleConditions, "Claws", "Hit: 6 (2d4 + 1) slashing damage. Instead of dealing damage, the test ghoul can grapple the target (escape DC 12).");
    const [grapple] = e.additionalActivities;
    expect(grapple.init).toMatchObject({ name: "Grapple Instead", type: "utility" });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0]).toMatchObject({ name: "Claws: Grappled", activityMatch: "Grapple Instead", statuses: ["Grappled"] });
    expect(feature(GrappleConditions, "Claws", "Hit: 6 (2d4 + 1) slashing damage.").additionalActivities).toEqual([]);
  });
});

describe("Vigilant", () => {
  it("is immune to Surprised when it can't be surprised", () => {
    const [effect] = feature(Vigilant, "Vigilant", "The test sentry can't be surprised.").effects;
    expect(effect.options?.transfer).toBe(true);
    expect(effect.changes?.[0]).toMatchObject({ key: "system.traits.ci.value", value: "surprised" });
    expect(feature(Vigilant, "Vigilant", "When the test sentry rolls Initiative, it can draw a weapon.").effects).toEqual([]);
  });
});

describe("WhirlwindOfSand", () => {
  const REACTION = "Trigger: The test husk is hit. Response: The test husk adds 3 to its AC against the attack and teleports up to 40 feet. Each creature of its choice within 10 feet of its destination space has the Blinded condition until the end of the test husk's next turn.";

  it("puts the AC bonus on the reaction's self use, the teleport and the blinding on their own uses", () => {
    const e = feature(WhirlwindOfSand, "Whirlwind of Sand", REACTION);
    expect(e.activity).toMatchObject({ name: "Whirlwind of Sand", targetSelf: true, rangeSelf: true, noTemplate: true });
    const [teleport, blind] = e.additionalActivities;
    expect(teleport.init).toMatchObject({ name: "Teleport", type: "teleport" });
    expect(teleport.build?.rangeOverride).toMatchObject({ value: "40", units: "ft" });
    expect(blind.init).toMatchObject({ name: "Whirlwind of Sand: Blinded", type: "utility" });
    expect(blind.overrides?.noeffect).toBe(false);
    expect(blind.build?.targetOverride).toMatchObject({ affects: { type: "creature", choice: true }, template: { type: "radius", size: "10", stationary: true } });
    expect(blind.build?.rangeOverride).toMatchObject({ units: "self" });
    const [ac, blinded] = e.effects;
    expect(ac).toMatchObject({ name: "Whirlwind of Sand: Benefit", activityMatch: "Whirlwind of Sand", daeSpecialDurations: ["isAttacked"] });
    expect(ac.options?.expiry).toBe("sourceStart");
    expect(ac.changes?.[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "3" });
    expect(blinded).toMatchObject({ name: "Whirlwind of Sand: Blinded", activityMatch: "Whirlwind of Sand: Blinded", statuses: ["Blinded"] });
    expect(blinded.options?.expiry).toBe("sourceEnd");
  });

  it("leaves a whirlwind that moves and reverts within the action to the parser", () => {
    const e = feature(WhirlwindOfSand, "Whirlwind of Sand", "The test husk becomes a whirl of grit, moves up to 40 feet, and reverts to its normal form.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

describe("ShadowSword", () => {
  it("drops the attack's area and gives the darkness cube its own utility hint", () => {
    const e = feature(ShadowSword, "Shadow Sword", "Hit: 9 (2d4 + 4) Cold damage. Afterwards the test duelist can fill an unoccupied 10-foot cube within 15 feet of the target with magical darkness, which remains for 3 minutes.");
    expect(e.activity).toMatchObject({ noTemplate: true, data: { target: { override: true, affects: { type: "creatureOrObject", count: "1" } } } });
    const [darkness] = e.additionalActivities;
    expect(darkness.init).toMatchObject({ name: "Shadow Sword: Darkness", type: "utility" });
    expect(darkness.build?.targetOverride?.template).toMatchObject({ type: "cube", size: "10" });
    expect(darkness.build?.rangeOverride).toMatchObject({ units: "spec", special: "Within 15 feet of the target" });
    expect(darkness.build?.durationOverride).toMatchObject({ value: "3", units: "minute" });
  });

  it("leaves a plain sword to the parser", () => {
    const e = feature(ShadowSword, "Shadow Sword", "Hit: 9 (2d4 + 4) Cold damage.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("BurningRider", () => {
  it("matches a 2024 burning rider by text, never an immunity", () => {
    expect(BurningRider.matches("Hit: 7 (2d4 + 2) Fire damage. If the target is a creature, it starts burning.")).toBe(true);
    expect(BurningRider.matches("Failure: 10 (3d6) Fire damage, and the target has the Burning condition.")).toBe(true);
    expect(BurningRider.matches("The cinder hound is immune to the Burning condition.")).toBe(false);
    expect(BurningRider.matches("While burning, the hound sheds bright light.")).toBe(false);
  });

  it("carries the Burning status and leaves the parser's other effects", () => {
    const e = feature(BurningRider, "Touch", "Hit: 7 (2d4 + 2) Fire damage. If the target is a creature, it starts burning.", { saveSectionActivityNames: () => [] });
    expect(e.effects).toMatchObject([{ name: "Touch: Burning", statuses: ["Burning"] }]);
    expect(e.effects[0].activitiesMatch).toBeUndefined();
    expect(e.clearAutoEffects).toBe(false);
  });

  it("gives a text naming other damage for its burning only the described rider", () => {
    const e = feature(BurningRider, "Fumes", "A creature that starts its turn within 10 feet of the ooze has the Burning condition (4d4 Acid). While the creature remains within 10 feet, the Burning condition cannot be removed.", { saveSectionActivityNames: () => [] });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0].statuses).toBeUndefined();
  });

  it.each(["(1d8)", "(4d6, same damage type)"])("describes Burning %s as other damage", (damage) => {
    const e = feature(BurningRider, "Trap", `Failure: The target has the Burning condition ${damage}.`, { saveSectionActivityNames: () => [] });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0].statuses).toBeUndefined();
  });

  it("describes burning that replaces the normal burning damage", () => {
    const e = feature(BurningRider, "Cinder Lash", "Hit: 9 (2d8) Fire damage. The target starts burning and loses 4 (1d8) hit points to fire as each of its turns begins, instead of the normal burning damage.", { saveSectionActivityNames: () => [] });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0].statuses).toBeUndefined();
  });

  it("keeps the plain Burning status on one option beside another's other damage", () => {
    const sections: Record<string, string> = {
      "Fire Spray": "Failure: 10 (3d6) Fire damage, and the target has the Burning condition.",
      "Acid Spray": "Failure: 10 (3d6) Acid damage, and the target has the Burning condition (2d4 Acid).",
    };
    const e = feature(BurningRider, "Spray", `The spray takes one of the following forms. ${Object.values(sections).join(" ")}`, {
      saveSectionActivityNames: (test: (text: string) => boolean) => Object.keys(sections).filter((name) => test(sections[name])),
    });
    expect(e.effects).toMatchObject([
      { name: "Spray: Burning", statuses: ["Burning"], activitiesMatch: ["Fire Spray"] },
      { name: "Spray: Burning", activitiesMatch: ["Acid Spray"] },
    ]);
  });

  it("links the rider to the options whose own text burns", () => {
    const sections: Record<string, string> = {
      "Acid Spray": "Failure: 10 (3d6) Acid damage, and the target has the Burning condition.",
      "Cold Spray": "Failure: 10 (3d6) Cold damage.",
    };
    const e = feature(BurningRider, "Spray", `Each creature in a cone is subjected to one of the following. ${Object.values(sections).join(" ")}`, {
      saveSectionActivityNames: (test: (text: string) => boolean) => Object.keys(sections).filter((name) => test(sections[name])),
    });
    expect(e.effects).toMatchObject([{ name: "Spray: Burning", activitiesMatch: ["Acid Spray"] }]);
  });
});

describe("SummonCreatures stand-in exceptions", () => {
  function summon(name: string, text: string) {
    const e = makeEnricherData(SummonCreatures, {
      name,
      actions: null,
      ddbParser: { strippedHtml: text, actionData: { damageParts: [] }, ddbMonster: { name: "Cairn" } },
    });
    e.document = { system: { activities: {} }, effects: [] };
    return e;
  }

  it("lowers the shared scores and silences the creature it places", () => {
    const e = summon("Animate Stones", "Animate Stones (1/Day). The cairn magically animates up to two stones it can see within 60 feet of itself. Each stone uses the Cairn Warden stat block, except it has Intelligence and Charisma scores of 1, it can't speak, and it lacks this action.");
    expect(e.activity).toMatchObject({ noeffect: false });
    expect(e.effects).toMatchObject([{ name: "Animate Stones", activityTypesMatch: ["summon"] }]);
    expect(e.effects[0].changes?.map((change) => [change.key, change.value, change.type])).toEqual([
      ["system.abilities.int.value", "1", "override"],
      ["system.abilities.cha.value", "1", "override"],
      ["system.traits.languages.custom", "Can't speak", "add"],
    ]);
  });

  it("reads each score given on its own", () => {
    const e = summon("Animate Stones", "Animate Stones (1/Day). The cairn magically animates up to two stones it can see within 60 feet of it. A stone has statistics like those of a cairn warden, except it has Intelligence 1 and Charisma 2, and it lacks this action option.");
    expect(e.effects[0].changes?.map((change) => [change.key, change.value])).toEqual([
      ["system.abilities.int.value", "1"],
      ["system.abilities.cha.value", "2"],
    ]);
  });

  it("makes the stand-in immune to the conditions it can't be given", () => {
    const e = summon("Animate Stones", "Animate Stones (1/Day). The cairn magically animates up to two stones it can see within 60 feet of it. A stone has statistics like those of a cairn warden, except it has Intelligence 1 and Charisma 1, it can't be charmed, frightened, or poisoned, and it lacks this action option.");
    expect(e.effects[0].changes?.map((change) => [change.key, change.value])).toEqual([
      ["system.abilities.int.value", "1"],
      ["system.abilities.cha.value", "1"],
      ["system.traits.ci.value", "charmed"],
      ["system.traits.ci.value", "frightened"],
      ["system.traits.ci.value", "poisoned"],
    ]);
  });

  it("adds no effect to a summon without exceptions", () => {
    const e = summon("Call Hounds", "Call Hounds (1/Day). The cairn magically calls 1d4 cave hound;cave hounds.");
    expect(e.effects).toEqual([]);
  });
});

describe("SunlightSensitivity on other situations", () => {
  it("describes a toggle with no light in its text by the trait alone", () => {
    const e = makeEnricherData(SunlightSensitivity, {
      name: "Aversion to Faith",
      actions: null,
      ddbParser: { strippedHtml: "The ghoulhound has Disadvantage on attack rolls while in a consecrated area." },
    });
    const [effect] = e.effects;
    expect(effect.options).toMatchObject({ transfer: true, disabled: true });
    expect(effect.options?.description).toBe("<p>Enable this effect while the trait below applies.</p><p>The ghoulhound has Disadvantage on attack rolls while in a consecrated area.</p>");
    expect(keys(effect)).toEqual(["system.rolls.attack.mode"]);
  });
});

describe("SorceryPoints", () => {
  it("makes the points the pool's uses, regained on a long rest when the text says so", () => {
    const e = feature(SorceryPoints, "Sorcery Points", "The test hexer has 6 sorcery points, and regains all expended sorcery points when it finishes a long rest. Its options follow:");
    expect(e.override?.uses).toEqual({ spent: 0, max: "6", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] });
  });

  it("gives no recovery the text does not state", () => {
    const e = feature(SorceryPoints, "Sorcery Points", "The test lizard has 2 sorcery points to use as it likes.");
    expect(e.override?.uses).toEqual({ spent: 0, max: "2", recovery: [] });
  });
});

describe("MetamagicOption", () => {
  it("is a utility used as the monster casts", () => {
    const e = feature(MetamagicOption, "Quickened Spell", "When the test hexer finishes casting a spell, it can spend 1 sorcery point to keep its hands free.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ activationType: "special", activationCondition: "When the test hexer finishes casting a spell", noConsumeTargets: true });
  });

  it("leaves an option that spends no points", () => {
    const e = feature(MetamagicOption, "Quickened Spell (2/Day)", "When the test hexer finishes casting a spell, it keeps its hands free.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
  });

  it("keeps the use of an option limited on its own", () => {
    const text = "When the test hexer casts a spell, it can spend 2 sorcery points to cast it faster.";
    const limited = feature(MetamagicOption, "Quickened Spell (2/Day)", text, { data: { system: { uses: { max: "2" } } } });
    expect(limited.activity?.noConsumeTargets).toBe(false);
    const open = feature(MetamagicOption, "Quickened Spell", text, { data: { system: { uses: { max: "" } } } });
    expect(open.activity?.noConsumeTargets).toBe(true);
  });
});

describe("Illumination with a radius the monster picks", () => {
  const light = (text: string) => {
    const e = makeEnricherData(Illumination, { name: "Variable Illumination", actions: null, ddbParser: { strippedHtml: text } });
    return Object.fromEntries((e.effects[0]?.changes ?? []).map((change) => [change.key, change.value]));
  };

  it("lights the largest radius, with dim light as far again", () => {
    expect(light("The bog lantern sheds bright light in a 10- to 30-foot radius and dim light for an additional number of feet equal to the chosen radius."))
      .toMatchObject({ "token.light.bright": "30", "token.light.dim": "60" });
  });

  it("lights dim light alone at its largest", () => {
    expect(light("The ember spirit sheds dim light in a 10- to 25-foot radius.")).toMatchObject({ "token.light.dim": "25" });
  });

  it("reads dim light 'within' a distance", () => {
    expect(light("The test wisp sheds dim light within 15 feet of itself.")).toMatchObject({ "token.light.dim": "15" });
  });

  it("adds dim light 'in an additional' distance to the bright radius", () => {
    expect(light("The test cinder sheds bright light in a 15-foot radius and dim light in an additional 15 feet."))
      .toMatchObject({ "token.light.bright": "15", "token.light.dim": "30" });
  });

  it.each(["to an additional 10 feet", "for another 10 feet"])("adds dim light '%s' to the bright radius", (wording) => {
    expect(light(`The test cinder sheds bright light in a 10-foot radius and dim light ${wording}.`))
      .toMatchObject({ "token.light.bright": "10", "token.light.dim": "20" });
  });

  it("reads light the monster 'gives off'", () => {
    expect(light("The test ember gives off bright light in a 20-foot radius and dim light for an additional 20 feet."))
      .toMatchObject({ "token.light.bright": "20", "token.light.dim": "40" });
  });

  it("reads a hyphenated 'foot-radius' and dim light 'in another' distance", () => {
    expect(light("The test bat sheds bright light in a 5-foot-radius and dim light in another 5 feet beyond this."))
      .toMatchObject({ "token.light.bright": "5", "token.light.dim": "10" });
  });

  it("reads dim light 'in a' radius as the whole radius", () => {
    expect(light("The test cinder sheds bright light in a 15-foot radius and dim light in a 35-foot radius."))
      .toMatchObject({ "token.light.bright": "15", "token.light.dim": "35" });
  });

  it("targets the light toggle at the monster, with no area", () => {
    const e = makeEnricherData(Illumination, { name: "Illumination", actions: null, ddbParser: { strippedHtml: "The test cinder sheds dim light within 5 feet of itself." } });
    expect(e.activity).toEqual({ targetType: "self", noTemplate: true });
  });
});

describe("CurlUp", () => {
  const TEXT = "The test urchin tucks itself into a thorny knot. Knotted, it can't move or make attacks, and its base armor class becomes 18. A creature that misses the urchin with a melee attack takes 3d4 piercing damage from the thorns.";

  it("curls up with the base AC and Speed 0, and rolls the quills on a miss", () => {
    const e = feature(CurlUp, "Curl Up", TEXT);
    const [effect] = e.effects;
    expect(effect.name).toBe("Curl Up: Curled Up");
    expect(effect.changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "system.attributes.ac.formulas", value: "18" }),
      expect.objectContaining({ key: "system.attributes.movement.multiplier", value: "0" }),
    ]));
    const [quills] = e.additionalActivities;
    expect(quills.init).toMatchObject({ name: "Quills", type: "damage" });
    expect(quills.build?.damageParts?.[0]).toMatchObject({ number: 3, denomination: 4, types: ["piercing"] });
    expect(quills.build?.activationOverride?.condition).toContain("melee");
  });

  it("leaves a curl with no armor class", () => {
    const e = feature(CurlUp, "Curl Up", "The test urchin tucks itself away and rolls downhill.");
    expect(e.effects).toEqual([]);
    expect(e.activity).toBeNull();
  });
});

describe("ShadowBlend", () => {
  it("turns the monster invisible with a bonus action, ending on an attack", () => {
    const e = feature(ShadowBlend, "Shadow Blend", "While in deep shade, the test lurker may take a bonus action to become invisible, staying so until it attacks or steps into sunlight.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ activationType: "bonus", activationCondition: "While in deep shade", targetSelf: true });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Shadow Blend: Invisible", statuses: ["Invisible"], daeSpecialDurations: ["1Attack"] });
    expect(effect.options?.transfer).toBe(false);
  });

  it("uses a special activation when the invisibility comes on its own", () => {
    const e = feature(ShadowBlend, "Shadow Blend", "While in deep shade, the test lurker becomes invisible until it attacks.");
    expect(e.activity).toMatchObject({ activationType: "special", activationCondition: "While in deep shade" });
  });

  it("leaves a blend that is not invisibility", () => {
    const e = feature(ShadowBlend, "Shadow Blend", "The test lurker is hard to spot in deep shade.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("RelentlessEndurance", () => {
  it("heals the monster to 1 hit point once per long rest", () => {
    const e = feature(RelentlessEndurance, "Relentless Endurance", "The first time the test brute would fall to 0 hit points, it drops to 1 hit point instead, and not again until it finishes a long rest.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ activationType: "special", targetSelf: true, addItemConsume: true });
    expect(e.activity?.data).toMatchObject({ healing: { custom: { enabled: true, formula: "1" } } });
    expect(e.override?.uses).toMatchObject({ max: "1", recovery: [{ period: "lr", type: "recoverAll" }] });
  });

  it("keeps the use a name already gives", () => {
    const e = feature(RelentlessEndurance, "Relentless Endurance (Recharges after a Long Rest)", "Knocked to 0 hit points, the test brute drops to 1 hit point instead.");
    expect(e.type).toBe("heal");
    expect(e.override).toBeNull();
  });

  it("leaves a version that asks for a save", () => {
    const e = feature(RelentlessEndurance, "Relentless Endurance", "At 0 hit points the test brute makes a DC 12 Constitution saving throw, and drops to 1 hit point instead on a success.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
  });
});

describe("SaveSuccessCondition", () => {
  it("gives the condition a success names, on either outcome of the save", () => {
    const e = feature(SaveSuccessCondition, "Howl", "The test banshee keens. Each listener within 20 feet must succeed on a DC 13 Wisdom saving throw or fall asleep. On a successful save, the target becomes frightened until the end of its next turn.");
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Howl: Frightened", statuses: ["Frightened"], onSave: true, activityTypesMatch: ["save"] });
    expect(effect.options?.expiry).toBe("targetEnd");
  });

  it("adds nothing to a save whose failure gives the condition", () => {
    const e = feature(SaveSuccessCondition, "Howl", "The test wolf bays. Creatures it picks within 50 feet make a DC 12 Wisdom saving throw or become frightened for 1 minute.");
    expect(e.effects).toEqual([]);
  });
});

describe("IntoxicatingTouch", () => {
  it("curses the hit target with Disadvantage on the named save and every ability check", () => {
    const [effect] = feature(IntoxicatingTouch, "Intoxicating Touch", "Hit: The target is magically cursed for 2 hours. Until the curse ends, the target has disadvantage on Charisma saving throws and all ability checks.").effects;
    expect(effect).toMatchObject({ name: "Intoxicating Touch: Cursed", activityTypesMatch: ["attack"], statuses: ["Cursed"] });
    expect(effect.options?.durationSeconds).toBe(7200);
    expect(keys(effect)).toEqual([
      "system.abilities.cha.save.roll.mode",
      ...["str", "dex", "con", "int", "wis", "cha"].map((ability) => `system.abilities.${ability}.check.roll.mode`),
    ]);
    expect(feature(IntoxicatingTouch, "Intoxicating Touch", "Hit: The target is charmed for 1 hour.").effects).toEqual([]);
  });
});

describe("SlayingLongbow", () => {
  it("applies Dead on the failed save that kills", () => {
    const [effect] = feature(SlayingLongbow, "Slaying Longbow", "Hit: 9 (2d8) piercing damage. If the target has 50 hit points or fewer, it must succeed on a DC 12 Constitution saving throw or die.").effects;
    expect(effect).toMatchObject({ name: "Slaying Longbow: Slain", activityTypesMatch: ["save"], statuses: ["Dead"] });
    expect(feature(SlayingLongbow, "Slaying Longbow", "Hit: 9 (2d8) piercing damage.").effects).toEqual([]);
  });
});

describe("SaveOnHit", () => {
  it("drops the attack's damage when the hit only calls for a save", () => {
    const text = "Ranged Weapon Attack: +6 to hit, range 20/40 ft., one creature. Hit: The target must make a DC 13 Dexterity saving throw, taking 13 (3d8) acid damage on a failed save, or half as much damage on a successful one.";
    expect(SaveOnHit.matches(text)).toBe(true);
    expect(SaveOnHit.matches("Hit: 9 (2d8) piercing damage, and the target must make a DC 13 Constitution saving throw, taking 7 (2d6) poison damage on a failed save.")).toBe(false);
    expect(feature(SaveOnHit, "Spit Acid", text).activity).toEqual({ removeDamageParts: true, primaryOnly: true });
  });
});

describe("TailSpike", () => {
  const spike = (traits: string) => feature(TailSpike, "Tail Spike", "Ranged Weapon Attack: +4 to hit, range 60/120 ft., one target. Hit: 6 (1d8 + 2) piercing damage.", {
    ddbMonster: { source: { specialTraitsDescription: traits } },
  });

  it("counts the spikes from the regrowth trait as the attack's uses", () => {
    expect(TailSpike.count("twenty-four")).toBe(24);
    expect(TailSpike.count("twelve")).toBe(12);
    expect(TailSpike.count("many")).toBeNull();
    const e = spike("<p><strong>Tail Spike Regrowth.</strong> The test beast has twelve tail spikes. Used spikes regrow when the test beast finishes a long rest.</p>");
    expect(e.override?.uses).toMatchObject({ max: "12", recovery: [{ period: "lr", type: "recoverAll" }] });
    expect(e.activity).toEqual({ addItemConsume: true, primaryOnly: true });
  });

  it("counts spines that regrow by the time of a long rest", () => {
    const e = spike("<p><strong>Limited Spines.</strong> The test devil has nine tail spines. Used spines regrow by the time it finishes a long rest.</p>");
    expect(e.override?.uses).toMatchObject({ max: "9", recovery: [{ period: "lr", type: "recoverAll" }] });
  });

  it("leaves a tail spike with no counted spikes to the parser", () => {
    const e = spike("<p><strong>Keen Smell.</strong> The test beast has advantage on Wisdom (Perception) checks that rely on smell.</p>");
    expect(e.override).toBeNull();
    expect(e.activity).toBeNull();
  });
});

describe("StatusRider curses", () => {
  it("gives the Vile Curse Disadvantage on attacks and every saving throw", () => {
    const [effect] = feature(StatusRider, "Vile Curse (Costs 3 Actions)", "A creature failing a DC 12 Charisma saving throw is cursed: it has disadvantage on attack rolls and saving throws.").effects;
    expect(effect).toMatchObject({ name: "Vile Curse: Cursed", statuses: ["Cursed"] });
    expect(keys(effect)).toEqual([
      "system.rolls.attack.mode",
      ...["str", "dex", "con", "int", "wis", "cha"].map((ability) => `system.abilities.${ability}.save.roll.mode`),
      "system.attributes.death.roll.mode",
    ]);
    expect(effect.changes?.every((change) => String(change.value) === "-1")).toBe(true);
    expect(feature(StatusRider, "Vile Curse", "The target must succeed on a DC 15 Wisdom saving throw or be cursed for 1 minute.").effects).toEqual([]);
  });

  it("halves speed and hinders Strength and Dexterity rolls for the Curse of the Evil Eye", () => {
    const [effect] = feature(StatusRider, "Curse of the Evil Eye (Recharges after a Short or Long Rest)", "A failed save leaves the creature twisted by a curse: its speed halved, it rolls with disadvantage on ability checks, saving throws, and attacks based on Strength or Dexterity.").effects;
    expect(keys(effect)).toEqual([
      "system.attributes.movement.multiplier",
      ...["str", "dex"].flatMap((ability) => [
        `system.abilities.${ability}.check.roll.mode`,
        `system.abilities.${ability}.save.roll.mode`,
        `system.abilities.${ability}.attack.roll.mode`,
      ]),
    ]);
  });
});

describe("StatusRider self riders", () => {
  it("puts Total Cover on a self utility, not on the creature the devourer takes over", () => {
    const e = feature(StatusRider, "Body Thief", "The test devourer wins a contest against a helpless creature and hides inside it, with total cover against attacks from outside.");
    const [extra] = e.additionalActivities ?? [];
    expect(extra.init).toEqual({ name: "Body Thief: Total Cover", id: "ddbStatusRidSelf", type: "utility" });
    expect(extra.build?.targetOverride?.affects?.type).toBe("self");
    expect(extra.build?.activationOverride?.condition).toBe("While inside its host");
    expect(extra.overrides?.noeffect).toBe(false);
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Body Thief: Total Cover", activityMatch: "Body Thief: Total Cover", statuses: ["coverTotal"] });
    expect(e.activity).toBeNull();
  });

  it("gives a rider with no roll of its own its activation condition", () => {
    const e = feature(StatusRider, "Curse of the Evil Eye", "A failed save leaves the creature twisted by a curse: its speed halved, it rolls with disadvantage on ability checks, saving throws, and attacks based on Strength or Dexterity.");
    expect(e.activity).toEqual({ activationCondition: "Used with Evil Eye: the use is spent on either result, and the curse applies only on a failed save", primaryOnly: true });
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("FormDamageType", () => {
  const TEXT = "Melee Weapon Attack: +5 to hit, reach 10 ft., one creature. Hit: 9 (2d8) slashing (cold in frost form) damage plus 7 (2d6) acid damage.";

  it("makes the form-typed dice the base and keeps the rest as extra parts", () => {
    const e = feature(FormDamageType, "Slam (Bite in Spider Form)", TEXT);
    expect(e.override?.data?.["system.damage.base"]).toMatchObject({ number: 2, denomination: 8, bonus: "", types: ["slashing", "cold"] });
    expect((e.activity?.data as { damage?: unknown } | undefined)?.damage).toMatchObject({ includeBase: true, parts: [{ number: 2, denomination: 6, types: ["acid"] }] });
  });

  it("leaves an attack with one damage type to the parser", () => {
    const e = feature(FormDamageType, "Claw", "Hit: 9 (2d8) slashing damage plus 7 (2d6) acid damage.");
    expect(e.activity).toBeNull();
    expect(e.override).toBeNull();
  });
});

describe("WoundedFury", () => {
  const TEXT = "While it has 5 hit points or fewer, the test brute has advantage on attack rolls and deals an extra 3 (1d6) damage to any target it hits with a melee attack.";

  it("gates attack Advantage and melee extra damage on the monster's own hit points", () => {
    const [effect] = feature(WoundedFury, "Wounded Fury", TEXT).effects;
    expect(effect.options).toMatchObject({ transfer: true });
    const [advantage, damage] = effect.changes ?? [];
    expect(advantage).toMatchObject({ key: "attack", type: "dnd5e.advantage" });
    expect(JSON.parse(String(advantage.conditions))).toEqual([{ k: "attributes.hp.value", o: "lte", v: 5 }]);
    expect(damage).toMatchObject({ key: "damage", type: "dnd5e.bonus", value: "1d6" });
    expect(JSON.parse(String(damage.conditions))).toEqual([
      { k: "attributes.hp.value", o: "lte", v: 5 },
      { k: "roll.attack.type", o: "exact", v: "melee" },
    ]);
  });

  it("drops the parser's damage activity, which would roll the extra dice twice", async () => {
    const e = feature(WoundedFury, "Wounded Fury", TEXT);
    e.document = { system: { activities: { dmg: { type: "damage" }, use: { type: "utility" } } }, effects: [] };
    await e.cleanup();
    expect(Object.keys(e.document.system.activities)).toEqual(["use"]);
  });

  it("adds nothing without the hit point threshold", () => {
    expect(feature(WoundedFury, "Wounded Fury", "The test brute deals an extra 3 (1d6) damage when it hits.").effects).toEqual([]);
  });
});

describe("Panpipes", () => {
  const TEXT = "The test piper plays one tune. Any creature within 30 feet of the test piper that hears it must succeed on a DC 11 Wisdom saving throw."
    + "Charming Melody. Charmed for 1 minute.Frightening Strain. Frightened for 1 minute.Gentle Lullaby. Unconscious for 1 minute.";

  it("builds one save per tune, each carrying its condition", () => {
    const e = feature(Panpipes, "Panpipes", TEXT);
    expect(e.activity?.name).toBe("Charming Melody");
    // every listener in the radius, not one creature at range
    const area = { target: { affects: { type: "creature", count: "" }, template: { type: "radius", size: "30", count: "1" } }, range: { units: "self" } };
    expect(e.activity?.data).toMatchObject(area);
    expect((e.activity?.data?.target as I5eActivityTarget | undefined)?.affects?.special).toBe(Panpipes.LISTENERS);
    expect(e.additionalActivities.map((extra) => [extra.id, extra.overrides?.name])).toEqual([
      ["ddbPanpipesFrigh", "Frightening Strain"],
      ["ddbPanpipesLulla", "Gentle Lullaby"],
    ]);
    for (const extra of e.additionalActivities) expect(extra.overrides?.data).toMatchObject(area);
    expect(e.effects.map((effect) => [effect.activityMatch, effect.statuses, effect.options?.durationSeconds])).toEqual([
      ["Charming Melody", ["Charmed"], 60],
      ["Frightening Strain", ["Frightened"], 60],
      ["Gentle Lullaby", ["Unconscious"], 60],
    ]);
    expect(e.effects[2].daeSpecialDurations).toEqual(["isDamaged"]);
    expect(e.clearAutoEffects).toBe(true);
  });

  it("leaves pipes without all three tunes to the parser", () => {
    const e = feature(Panpipes, "Panpipes", "The test satyr plays a tune. Each creature within 60 feet must succeed on a DC 13 Wisdom saving throw or be charmed for 1 minute.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

describe("StatusRider area riders", () => {
  const TEXT = "When the test husk first takes damage, any living creature within 5 feet of it must succeed on a DC 9 Constitution saving throw or have disadvantage on attack rolls, saving throws, and ability checks for 1 minute.";

  it("builds a Disadvantage effect on every roll, and a radius around the zombie with its trigger, for the save", () => {
    const e = feature(StatusRider, "Ash Puff", TEXT);
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Ash Puff: Disadvantage", options: { durationSeconds: 60 } });
    expect(effect.statuses).toBeUndefined();
    expect(keys(effect)).toEqual([
      "system.rolls.attack.mode",
      ...["str", "dex", "con", "int", "wis", "cha"].flatMap((ability) => [
        `system.abilities.${ability}.save.roll.mode`,
        `system.abilities.${ability}.check.roll.mode`,
      ]),
      "system.attributes.death.roll.mode",
    ]);
    expect(effect.changes?.every((change) => String(change.value) === "-1")).toBe(true);
    expect(e.activity).toMatchObject({
      activationCondition: "The first time the zombie takes damage",
      primaryOnly: true,
      data: {
        target: { affects: { type: "creature", count: "", special: "Living creatures" }, template: { type: "radius", size: "5" } },
        range: { units: "self" },
      },
    });
  });

  it("leaves a puff with another rider to the parser", () => {
    const e = feature(StatusRider, "Ash Puff", "Each creature within 5 feet of the test husk must succeed on a DC 9 Constitution saving throw or be poisoned for 1 minute.");
    expect(e.effects).toEqual([]);
    expect(e.activity).toBeNull();
  });
});

describe("CreatureTypeExtraDamage", () => {
  it("emits an AC5e damage bonus of the weapon-typed dice against the named creature type, and the trigger as the condition", () => {
    const e = feature(CreatureTypeExtraDamage, "Undead Slayer", "When the test hunter hits an undead with a weapon attack, the undead takes an extra 5 (2d4) damage of the weapon's type.");
    expect(e.activity).toEqual({ activationCondition: "Hits an undead with a weapon attack" });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Undead Slayer", ac5eOnly: true, options: { transfer: true } });
    expect(effect.ac5eChanges?.[0]).toMatchObject({
      key: "flags.automated-conditions-5e.damage.bonus",
      value: "bonus=2d4; hasAttack && (actionType.mwak || actionType.rwak) && opponentActor.creatureType.includes('undead')",
    });
  });

  it("types the dice when the text names a damage type", () => {
    const [effect] = feature(CreatureTypeExtraDamage, "Soul Sentry", "When the test hound hits a fiend with a weapon attack, the target takes an extra 4 (1d8) radiant damage.").effects;
    expect(effect.ac5eChanges?.[0].value).toBe("bonus=1d8[radiant]; hasAttack && (actionType.mwak || actionType.rwak) && opponentActor.creatureType.includes('fiend')");
  });

  it("reads the extra dice of any weapon attack the monster makes against a creature type", () => {
    const e = feature(CreatureTypeExtraDamage, "Giant Slayer", "Trained by old hunters, each weapon attack that the test smith makes against a giant deals an extra 4 (1d8) damage on a hit, if it can see the giant.");
    expect(e.activity).toEqual({ activationCondition: "Hits a giant with a weapon attack" });
    expect(e.effects[0].ac5eChanges?.[0].value).toBe("bonus=1d8; hasAttack && (actionType.mwak || actionType.rwak) && opponentActor.creatureType.includes('giant')");
  });

  it("leaves a word that is no creature type to the parser", () => {
    const e = feature(CreatureTypeExtraDamage, "Undead Slayer", "When the test hunter hits an enemy with a weapon attack, the enemy takes an extra 5 (2d4) damage of the weapon's type.");
    expect(e.activity).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("VladimirHorngaard Greatsword", () => {
  it("clears the attack's extra parts and asks for a duplicate named for the foe carrying the extra dice", () => {
    const e = feature(Greatsword, "+2 Greatsword", "Melee Weapon Attack: +7 to hit, reach 5 ft., one target. Hit: 13 (2d8 + 4) slashing damage. Against the test lich, the knight deals an extra 9 (2d8) radiant damage with the weapon.");
    expect(e.activity).toEqual({ removeDamageParts: true });
    const [copy] = e.additionalActivities;
    expect(copy.duplicate).toBe(true);
    expect(copy.overrides).toMatchObject({
      name: "Against the test lich",
      activationCondition: "The target is the test lich",
      data: { damage: { parts: [{ number: 2, denomination: 8, types: ["radiant"] }] } },
    });
  });

  it("leaves a greatsword with no foe to the parser", () => {
    const e = feature(Greatsword, "+2 Greatsword", "Melee Weapon Attack: +7 to hit, reach 5 ft., one target. Hit: 13 (2d8 + 4) slashing damage.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("SilveredWeapon", () => {
  it("adds the Silvered property to a weapon and leaves other documents alone", () => {
    const e = makeEnricherData(SilveredWeapon, { name: "Silvered Rapier", actions: null, ddbParser: { strippedHtml: "Hit: 7 (1d8 + 3) piercing damage." } });
    const weapon = { type: "weapon", system: { properties: ["fin"] } };
    e.override.func?.({ enricher: { data: weapon } });
    expect(weapon.system.properties).toEqual(["fin", "sil"]);
    const feat = { type: "feat", system: { properties: [] as string[] } };
    e.override.func?.({ enricher: { data: feat } });
    expect(feat.system.properties).toEqual([]);
  });
});

describe("StatusRider spore and gaze riders", () => {
  it("poisons each creature within 5 feet when the monster takes damage", () => {
    const e = feature(StatusRider, "Poison Spores", "Anyone within 5 feet of the sporeling when this happens must succeed or be poisoned for 1 minute.");
    expect(e.effects).toMatchObject([{ name: "Poison Spores: Poisoned", statuses: ["Poisoned"], options: { durationSeconds: 60 } }]);
    expect(e.activity).toMatchObject({
      activationCondition: "Whenever it takes damage",
      primaryOnly: true,
      data: { target: { template: { type: "radius", size: "5" } }, range: { units: "self" } },
    });
  });

  it("leaves spores with another rider to the parser", () => {
    const e = feature(StatusRider, "Poison Spores", "Each creature within 10 feet of the test sporeling must succeed on a DC 10 Constitution saving throw or be blinded for 1 minute.");
    expect(e.effects).toEqual([]);
    expect(e.activity).toBeNull();
  });

  it.each([
    ["1 Beguiling Gaze", "The target is stunned until the start of the test lord's turn.", "Stunned"],
    ["2 Hypnotic Gaze", "The target is charmed by the test lord until the start of the test lord's turn.", "Charmed"],
  ])("gives the %s outcome its condition until the gazer's next turn", (name, text, status) => {
    const e = feature(StatusRider, name, text);
    expect(e.effects).toMatchObject([{ name: `${name}: ${status}`, statuses: [status], options: { expiry: "sourceStart" } }]);
    expect(e.activity).toMatchObject({ activationCondition: "A target that failed the Gaze save" });
  });
});

describe("QuenthelBaenre Disintegrate", () => {
  it("makes the throne casting a Dexterity save on one creature within 60 feet, with no damage on a success", () => {
    const e = feature(Disintegrate, "Disintegrate", "From the test chair the priestess may cast disintegrate (save DC 17); a foe that fails its saving throw takes 6d6 + 12 force damage.");
    expect(e.type).toBe("save");
    expect(e.activity).toMatchObject({
      data: {
        range: { value: "60", units: "ft" },
        target: { affects: { type: "creature", count: "1" }, template: { type: "" } },
        save: { ability: ["dex"], dc: { calculation: "", formula: "17" } },
        damage: { onSave: "none", parts: [{ number: 6, denomination: 6, bonus: "12", types: ["force"] }] },
      },
    });
  });

  it("leaves a text with no save DC to the parser", () => {
    const e = feature(Disintegrate, "Disintegrate", "The priestess casts disintegrate; a foe that fails its saving throw takes 6d6 + 12 force damage.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
  });
});

describe("PuddingKing CreateGreenSlime", () => {
  it("asks for no area, so the placement distance stays a range only", () => {
    const e = makeEnricherData(CreateGreenSlime, { name: "Create Green Slime", actions: null, ddbParser: { strippedHtml: "The test king creates a patch of slime within 30 feet of it." } });
    expect(e.activity).toEqual({ noTemplate: true });
  });
});

describe("GashTheGnoll Wounded", () => {
  it("gives a lasting disadvantage on Wisdom checks and saves", () => {
    const [effect] = feature(Wounded, "Wounded", "The test gnoll has disadvantage on Wisdom checks and Wisdom saving throws.").effects;
    expect(effect).toMatchObject({ name: "Wounded", options: { transfer: true } });
    expect(keys(effect)).toEqual(["system.abilities.wis.check.roll.mode", "system.abilities.wis.save.roll.mode"]);
    expect(effect.changes?.every((change) => String(change.value) === "-1")).toBe(true);
  });

  it("leaves other wounds to the parser", () => {
    expect(feature(Wounded, "Wounded", "The test gnoll's speed is halved.").effects).toEqual([]);
  });
});

describe("VilnTirin ScimitarOfSpeed", () => {
  const TRAIT = "The test duelist's quick blade strikes once more as a bonus action.";

  it("asks for a bonus action duplicate of the action's attack", () => {
    const e = feature(ScimitarOfSpeed, "Scimitar of Speed", "Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 5 (1d6 + 2) slashing damage.", { type: "action" });
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([{ duplicate: true, overrides: { name: "Bonus Action Attack", activationType: "bonus", activationCondition: "One attack on her turn" } }]);
  });

  it("asks for the trait to be a bonus action utility with its damage parts removed", () => {
    const e = feature(ScimitarOfSpeed, "Scimitar of Speed", TRAIT, { type: "special" });
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ activationType: "bonus", removeDamageParts: true });
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("StatusRider Eye of Frost", () => {
  it("restrains the target of the ray when it hits", () => {
    const e = feature(StatusRider, "Eye of Frost", "The test shiver fires a cold ray; on a hit the target is also restrained until it breaks free.");
    expect(e.effects).toMatchObject([{ name: "Eye of Frost: Restrained", statuses: ["Restrained"], options: { durationSeconds: null } }]);
    expect(e.activity).toMatchObject({ activationCondition: "If the ray of frost hits" });
  });
});

describe("Stonemelder BlackEarthRod", () => {
  const TEXT = "Hit: 4 (1d6 + 1) cold damage. The test mage can also expend a spell slot to deal extra damage, dealing 3d6 cold damage for a 1st level slot, plus an additional 1d6 for each level of the slot above 1st.";

  it("moves the slot dice off the hit to a damage roll spending a scaling spell slot", () => {
    const e = feature(BlackEarthRod, "Black Earth Rod", TEXT);
    expect(e.activity).toEqual({ removeDamageParts: true });
    const [slot] = e.additionalActivities;
    expect(slot.init).toMatchObject({ name: "Spell Slot Damage", id: "ddbBlkEarthSlot1", type: "damage" });
    expect(slot.init?.id).toHaveLength(16);
    expect(slot.build?.damageParts).toMatchObject([{ number: 3, denomination: 6, types: ["cold"], scaling: { mode: "whole", number: 1 } }]);
    expect(slot.overrides?.data?.consumption).toMatchObject({
      targets: [{ type: "spellSlots", value: "1", target: "1", scaling: { mode: "level" } }],
      scaling: { allowed: true },
    });
  });

  it("leaves a rod whose added dice differ from the base dice to the parser", () => {
    const e = feature(BlackEarthRod, "Black Earth Rod", TEXT.replace("additional 1d6", "additional 1d8"));
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("CrushingWaveReaver SharktoothedLongsword", () => {
  const damageOf = (activity: IDDBAdditionalActivity) => (activity.overrides?.data as { damage?: I5eActivityDamage } | undefined)?.damage;

  it("asks for one- and two-handed copies with one more weapon die against an unarmored target", () => {
    const e = feature(SharktoothedLongsword, "Sharktoothed Longsword", "Hit: 5 (1d6 + 2) slashing damage, or 6 (1d8 + 2) slashing damage if used with two hands. Against a target wearing no armor, the raider deals an extra die of damage with this blade.");
    expect(e.additionalActivities.map((a) => [a.overrides?.name, damageOf(a)?.parts?.[0]?.number, damageOf(a)?.parts?.[0]?.denomination])).toEqual([
      ["No Armor", 2, 6],
      ["No Armor, Two Hands", 2, 8],
    ]);
    expect(e.additionalActivities.every((a) => a.duplicate && damageOf(a)?.includeBase === false)).toBe(true);
  });

  it("keeps the hit's @mod on both copies", () => {
    const e = feature(SharktoothedLongsword, "Sharktoothed Longsword", "Hit: 5 (1d6 + 2) slashing damage, or 6 (1d8 + 2) slashing damage if used with two hands. Against a target wearing no armor, the raider deals an extra die of damage with this blade.", {
      actionData: {
        baseAbility: "str",
        damageParts: [
          {
            damageString: "1d6 + @mod",
            damageTypes: ["slashing"],
            damageHasMod: true,
            part: { number: 1, denomination: 6, bonus: "@mod", types: ["slashing"] },
          },
        ],
      },
      ddbMonster: { npc: { system: { abilities: { str: { value: 14 } } } } },
    });
    expect(e.additionalActivities.map((a) => damageOf(a)?.parts?.[0]?.bonus)).toEqual(["@mod", "@mod"]);
  });

  it("leaves a sword with no unarmored rider to the parser", () => {
    expect(feature(SharktoothedLongsword, "Sharktoothed Longsword", "Hit: 5 (1d6 + 2) slashing damage.").additionalActivities).toEqual([]);
  });
});

describe("EternalFlameGuardian FlamingWeapon", () => {
  it("makes the bonus action a self use adding the fire dice to melee weapon damage until the end of its next turn", () => {
    const e = feature(FlamingWeapon, "Flaming Weapon", "The test guard sets its blade alight; while lit, the weapon deals an extra 4 (1d8) fire damage on a hit.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "self", rangeSelf: true });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Flaming Weapon", options: { expiry: "sourceEnd" } });
    expect(effect.changes?.[0]).toEqual(ChangeHelper.ruleBonusChange("damage", "1d8[fire]", { conditions: ChangeHelper.MELEE_WEAPON_ATTACK_FILTER }));
  });
});

describe("HowlingHatredInitiate GuidingWind", () => {
  it("gives advantage on the next ranged attack, ending after one attack under midi-qol or AC5e", () => {
    const [effect] = feature(GuidingWind, "Guiding Wind", "The test scout gains advantage on the next ranged attack roll it makes this round.").effects;
    expect(effect).toMatchObject({ name: "Guiding Wind", daeSpecialDurations: ["1Attack:rwak", "1Attack:rsak"], options: { expiry: "sourceEnd" } });
    expect(effect.changes?.[0]).toEqual(ChangeHelper.ruleAdvantageChange("attack", { conditions: ChangeHelper.RANGED_ATTACK_FILTER }));
    expect(effect.ac5eChanges?.[0].value).toBe("once; actionType.rwak || actionType.rsak");
  });
});

describe("Ogremoch IlluminatingCrystals", () => {
  it("outlines every creature in the radius around the monster in dim light that grants advantage", () => {
    const e = feature(IlluminatingCrystals, "Illuminating Crystals", "Each creature within 20 feet of the test titan becomes outlined in orange light, shedding dim light in a 5-foot radius.");
    expect(e.activity?.data).toMatchObject({ target: { template: { type: "radius", size: "20" } }, range: { units: "self" } });
    const [effect] = e.effects;
    expect(effect.changes?.find((change) => change.key === "token.light.dim")?.value).toBe("5");
    expect(effect.midiChanges?.[0].key).toBe("flags.midi-qol.grants.advantage.attack.all");
    expect(effect.ac5eChanges?.[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.advantage", value: "canSee" });
  });
});

describe("YanCBin PealOfThunder", () => {
  it("centres the radius on the monster", () => {
    const e = feature(PealOfThunder, "Peal of Thunder", "The test storm booms across 200 feet. Each creature within 15 feet of the test storm takes 4 (1d8) thunder damage.");
    expect(e.activity?.data).toMatchObject({ target: { template: { type: "radius", size: "15" } }, range: { units: "self" } });
  });
});

describe("Olhydra WaterToAcid", () => {
  const TEXT = "The test spirit turns to acid until its next turn. Any creature that comes into contact with the test spirit takes 5 (1d10) acid damage. Any creature grappled by the test spirit takes 11 (2d10) acid damage at the start of its turn.";

  it("makes the legendary action a self use with free contact and grappled-creature damage rolls", () => {
    const e = feature(WaterToAcid, "Water to Acid", TEXT);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, targetType: "self" });
    const [contact, grappled] = e.additionalActivities;
    expect(contact.init).toMatchObject({ name: "Acid Contact", id: "ddbWaterAcidCnt1", type: "damage" });
    expect(contact.init?.id).toHaveLength(16);
    expect(contact.build?.damageParts).toMatchObject([{ number: 1, denomination: 10, types: ["acid"] }]);
    expect(contact.overrides).toMatchObject({ noConsumeTargets: true });
    expect(grappled.init).toMatchObject({ name: "Ongoing Damage", id: "ddbWaterAcidGrp1", type: "damage" });
    expect(grappled.init?.id).toHaveLength(16);
    expect(grappled.build?.activationOverride?.type).toBe("turnStart");
    expect(grappled.build?.damageParts).toMatchObject([{ number: 2, denomination: 10, types: ["acid"] }]);
    expect(grappled.overrides).toMatchObject({ noConsumeTargets: true });
  });

  it("leaves a body with no contact damage to the parser", () => {
    const e = feature(WaterToAcid, "Water to Acid", "The test spirit turns to acid until its next turn.");
    expect(e.type).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("ChiefKarthaKaya FlameTongueGreatsword", () => {
  const TEXT = "Hit: 9 (2d6 + 2) slashing damage. The test chief lights the blade with a spoken word. While the sword is ablaze, it deals an extra 3 (1d6) fire damage on a hit, and it sheds a red glow.";
  const damageOf = (activity: IDDBAdditionalActivity) => (activity.overrides?.data as { damage?: I5eActivityDamage } | undefined)?.damage;

  it("keeps the fire dice off the plain attack and adds them on an Ablaze copy", () => {
    const e = feature(FlameTongueGreatsword, "Flame tongue Greatsword", TEXT);
    expect(e.activity).toEqual({ removeDamageParts: true });
    const [ablaze] = e.additionalActivities;
    expect(ablaze).toMatchObject({ duplicate: true, overrides: { name: "Ablaze", activationCondition: "While the sword is ablaze" } });
    expect(damageOf(ablaze)).toMatchObject({ includeBase: true, parts: [{ number: 1, denomination: 6, types: ["fire"] }] });
  });

  it("leaves a sword with no ablaze clause to the parser", () => {
    const e = feature(FlameTongueGreatsword, "Flame tongue Greatsword", "Hit: 9 (2d6 + 2) slashing damage.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("CloudGiantVariant WindAura", () => {
  it("makes a concentration self use whose effect penalises ranged weapon attacks against the giant", () => {
    const e = feature(WindAura, "Wind Aura", "A wind surrounds the test giant. While it lasts, the giant gains a +3 bonus to its AC against ranged weapon attacks.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "self", data: { duration: { units: "perm", concentration: true } } });
    const [effect] = e.effects;
    expect(effect.name).toBe("Wind Aura");
    expect(effect.ac5eChanges?.[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.bonus", value: "bonus=-3; actionType.rwak" });
  });

  it("leaves an aura with no AC bonus to the parser", () => {
    const e = feature(WindAura, "Wind Aura", "A wind surrounds the test giant.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("Tressym DetectInvisibility", () => {
  it("gives a passive see invisibility sense and token detection mode at the printed range", () => {
    const [effect] = feature(DetectInvisibility, "Detect Invisibility", "The test cat's eyes glow green. Within 30 feet of the test cat, magical invisibility fails to conceal anything it looks at.").effects;
    expect(effect).toMatchObject({ name: "Detect Invisibility", options: { transfer: true } });
    expect(effect.changes?.[0]).toMatchObject({ key: "system.attributes.senses.special", value: ";See Invisibility (30ft)" });
    expect(effect.tokenChanges).toEqual(ChangeHelper.detectionModeChanges("seeInvisibility", 30));
  });

  it("leaves other wording to the parser", () => {
    expect(feature(DetectInvisibility, "Detect Invisibility", "The test cat notices hidden things.").effects).toEqual([]);
  });
});

describe("ReducedThreat", () => {
  it("takes the penalty off every ability check and saving throw", () => {
    const [effect] = feature(ReducedThreat, "Reduced Threat", "This test beast is a weaker copy and has -3 penalty on all ability checks and saving throws.").effects;
    expect(effect).toMatchObject({ name: "Reduced Threat", options: { transfer: true } });
    expect(effect.changes?.map((change) => [change.key, change.value, change.type])).toEqual([
      ["check", "-3", "dnd5e.bonus"],
      ["save", "-3", "dnd5e.bonus"],
    ]);
  });

  it("leaves other wording to the parser", () => {
    expect(feature(ReducedThreat, "Reduced Threat", "This test beast has fewer hit points.").effects).toEqual([]);
  });
});

describe("MinimumArmorClass", () => {
  it("raises the AC floor to the printed minimum", () => {
    const [effect] = feature(MinimumArmorClass, "Barkskin", "The test thrall's AC can't be lower than 15.").effects;
    expect(effect).toMatchObject({ name: "Barkskin", options: { transfer: true } });
    expect(effect.changes?.[0]).toMatchObject({ key: "system.attributes.ac.min", value: "15", type: "upgrade" });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(MinimumArmorClass, "Barkskin", "The test thrall's skin is rough.").effects).toEqual([]);
  });
});

describe("ReducedthreatWight ThrownUrn", () => {
  const TEXT = "Hit: 2 (1d4) bludgeoning damage. Whoever then touches an urn rolls a DC 12 Wisdom saving throw, taking 7 (2d6) necrotic damage on a failure.";

  it("keeps the hit's damage on the attack and makes the parser's save the touch's save", async () => {
    const e = feature(ThrownUrn, "Thrown Urn", TEXT);
    expect((e.activity?.data as { damage?: I5eActivityDamage } | undefined)?.damage?.parts).toMatchObject([{ number: 1, denomination: 4, types: ["bludgeoning"] }]);
    const save = { name: "Save", type: "save", activation: { type: "action", value: 1, condition: "" }, range: {}, damage: { includeBase: true, onSave: "half", parts: [] } };
    e.document = { system: { activities: { attack: { type: "attack" }, save } }, effects: [] };
    await e.cleanup();
    expect(save.name).toBe("Touch Urn");
    expect(save.activation).toMatchObject({ type: "special", value: null });
    expect(save.range).toMatchObject({ override: true, units: "any" });
    expect(save.damage).toMatchObject({ includeBase: false, onSave: "none", parts: [{ number: 2, denomination: 6, types: ["necrotic"] }] });
  });

  it("leaves an urn with no touch clause to the parser", () => {
    expect(feature(ThrownUrn, "Thrown Urn", "Hit: 2 (1d4) bludgeoning damage.").activity).toBeNull();
  });
});

describe("ThornSlinger AdhesiveBlossoms", () => {
  it("keeps the parsed activities and adds end of turn damage to every grappled creature", () => {
    const e = feature(AdhesiveBlossoms, "Adhesive Blossoms", "The test vine sticks to whatever brushes it, and a Small creature stuck to it is grappled (escape DC 10). At the end of each of the test vine's turns, anything grappled by it takes 2 (1d4) poison damage.");
    expect(e.activity).toMatchObject({ name: "Adhere" });
    expect(e.keepParsedActivities).toBe(true);
    const [damage] = e.additionalActivities;
    expect(damage.init).toEqual({ name: "Grappled Damage", id: "ddbAdhesiveAcid1", type: "damage" });
    expect(damage.build).toMatchObject({
      activationOverride: { type: "turnEnd" },
      targetOverride: { affects: { count: "" } },
      rangeOverride: { units: "self" },
      damageParts: [{ number: 1, denomination: 4, types: ["poison"] }],
    });
  });

  it("adds nothing when there is no turn damage", () => {
    expect(feature(AdhesiveBlossoms, "Adhesive Blossoms", "Anything stuck to the test vine is grappled (escape DC 10).").additionalActivities).toEqual([]);
  });
});

describe("Nereid AquaticInvisibility", () => {
  it("applies Invisible to itself with no duration", () => {
    const e = feature(AquaticInvisibility, "Aquatic Invisibility", "While underwater, the test sprite can make itself invisible as a bonus action until it surfaces.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "self", activationCondition: "While immersed in water", data: { duration: { units: "perm" } } });
    expect(e.effects[0]).toMatchObject({ name: "Aquatic Invisibility", statuses: ["Invisible"], options: { durationSeconds: null } });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(AquaticInvisibility, "Aquatic Invisibility", "The test sprite swims well.").effects).toEqual([]);
  });
});

describe("JarlGrugnur ArrowCatchingShield", () => {
  it("gives a standing AC bonus against ranged attacks, AC5e first and a disabled toggle without it", () => {
    const [ac5e, toggle] = feature(ArrowCatchingShield, "Arrow-Catching Shield", "The test jarl gains a +3 bonus to AC against ranged attacks while carrying this shield.").effects;
    expect(ac5e).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
    expect(ac5e.ac5eChanges?.[0]).toMatchObject({ key: "flags.automated-conditions-5e.modifyAC", value: "bonus=3; actionType.rwak || actionType.rsak" });
    expect(toggle).toMatchObject({ ac5eNever: true, options: { transfer: true, disabled: true } });
    expect(toggle.changes?.[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "3" });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(ArrowCatchingShield, "Arrow-Catching Shield", "The test jarl can block an arrow.").effects).toEqual([]);
  });
});

describe("ErkyTimbers ChannelDivinityTurnUndead", () => {
  const TEXT = "The test priest raises a charm, and each undead standing within 20 feet that notices it rolls a Wisdom saving throw. A creature that fails is turned. The priest gets this once after each short or long rest.";

  it("makes a Wisdom save around the caster, once per short rest, applying Turned", () => {
    const e = feature(ChannelDivinityTurnUndead, "Channel Divinity: Turn Undead", TEXT);
    expect(e.type).toBe("save");
    expect(e.activity).toMatchObject({
      addItemConsume: true,
      data: {
        save: { ability: ["wis"], dc: { calculation: "wis" } },
        target: { affects: { type: "creature", choice: true, special: "Undead" }, template: { type: "radius", size: "20" } },
      },
    });
    expect(e.override?.uses).toEqual({ spent: 0, max: "1", recovery: [{ period: "sr", type: "recoverAll", formula: "" }] });
    expect(e.effects[0]).toMatchObject({ name: "Turned", options: { durationSeconds: 60 } });
  });

  it("spends no use when the text gives no rest limit", () => {
    const e = feature(ChannelDivinityTurnUndead, "Channel Divinity: Turn Undead", "Each undead within 20 feet of the test priest rolls a Wisdom saving throw.");
    expect(e.activity).toMatchObject({ addItemConsume: false });
    expect(e.override).toBeNull();
  });

  it("leaves other wording to the parser", () => {
    const e = feature(ChannelDivinityTurnUndead, "Channel Divinity: Turn Undead", "The test priest prays.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("Nereid WaterLash", () => {
  it("strikes one creature in range instead of covering the cube", () => {
    const e = feature(WaterLash, "Water Lash", "The test sprite raises a 5-foot cube of water within 40 feet and has it strike one target, which rolls a DC 12 Strength saving throw.");
    expect(e.activity).toMatchObject({ noTemplate: true, targetType: "creature", targetCount: "1", rangeType: "spec", rangeSpecial: "A target within 5 feet of a cube of water within 40 feet" });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(WaterLash, "Water Lash", "The test sprite splashes a creature.").activity).toBeNull();
  });
});

describe("Kelpie DrowningHypnosis", () => {
  it("times the save with concentration for the printed minutes", () => {
    const e = feature(DrowningHypnosis, "Drowning Hypnosis", "A failed DC 10 Wisdom saving throw leaves the target charmed for as long as the test kelpie maintains concentration, up to 5 minutes.");
    expect(e.activity).toEqual({ data: { duration: { value: "5", units: "minute", concentration: true } } });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(DrowningHypnosis, "Drowning Hypnosis", "The test kelpie hums.").activity).toBeNull();
  });
});

describe("Vargouille Kiss", () => {
  it("targets one creature in reach instead of an area", () => {
    const e = feature(Kiss, "Kiss", "The test head kisses one sleeping creature within 5 feet of it, which rolls a DC 10 Charisma saving throw.");
    expect(e.activity).toMatchObject({
      noTemplate: true,
      overrideTarget: true,
      rangeType: "ft",
      rangeValue: 5,
      data: { target: { affects: { type: "creature", count: "1", special: "Sleeping creature" }, template: { type: "" } } },
    });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(Kiss, "Kiss", "The test head blows a kiss.").activity).toBeNull();
  });
});

describe("OrcNurturedOneOfYurtrus CorruptedCarrier", () => {
  it("makes the death burst an emanation of the printed size", () => {
    const e = feature(CorruptedCarrier, "Corrupted Carrier", "At 0 hit points the test orc explodes, and any creature within 15 feet of it must make a DC 10 Constitution saving throw. The creature takes 3 (1d6) poison damage on a failure.");
    expect(e.activity).toMatchObject({ rangeSelf: true, data: { target: { affects: { type: "creature" }, template: { type: "radius", size: "15" } } } });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(CorruptedCarrier, "Corrupted Carrier", "The test orc is sickly.").activity).toBeNull();
  });
});

describe("BheurHag MaddeningFeast", () => {
  it("makes the save an emanation of chosen creatures around the hag", () => {
    const e = feature(MaddeningFeast, "Maddening Feast", "The test hag eats a meal within 5 feet of her. Each creature of her choice that is within 30 feet of her rolls a DC 10 Wisdom saving throw.");
    expect(e.activity).toMatchObject({
      rangeSelf: true,
      overrideTarget: true,
      data: { target: { affects: { type: "creature", choice: true, special: "" }, template: { type: "radius", size: "30" } } },
    });
    const seen = feature(MaddeningFeast, "Maddening Feast", "Each creature of her choice that is within 30 feet of her and able to see her rolls a DC 10 Wisdom saving throw.");
    expect(seen.activity).toMatchObject({ data: { target: { affects: { special: "Able to see the hag" } } } });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(MaddeningFeast, "Maddening Feast", "The test hag eats a meal.").activity).toBeNull();
  });
});

describe("Boggle DimensionalRift", () => {
  it("places no area for a rift in an opening", () => {
    const e = feature(DimensionalRift, "Dimensional Rift", "The test boggle can create a small rift within an opening it can see within 5 feet of it.");
    expect(e.activity).toEqual({ noTemplate: true });
    expect(feature(DimensionalRift, "Dimensional Rift", "The test boggle creates a small rift within an opening nearby.").activity).toEqual({ noTemplate: true });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(DimensionalRift, "Dimensional Rift", "The test boggle tears a hole in the air.").activity).toBeNull();
  });
});

describe("CaveFisher Filament", () => {
  it("is an action save by the grappled creature at a special range", () => {
    const e = feature(Filament, "Filament", "One creature grappled by the test fisher's sticky filament rolls a DC 10 Strength saving throw. On a failure it lands within 5 feet of the fisher, which then bites it as a bonus action.");
    expect(e.activity).toMatchObject({ activationType: "action", targetCount: "1", rangeType: "spec", rangeSpecial: "The creature grappled by the filament" });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(Filament, "Filament", "The test fisher spins a line.").activity).toBeNull();
  });
});

describe("Mantrap AttractivePollen", () => {
  it("is a self emanation on the creature kinds the text names", () => {
    const e = feature(AttractivePollen, "Attractive Pollen", "Sneezing fits start as the test plant releases pollen out to a radius of 20 feet. Any beast or plant within the area must roll a DC 10 Wisdom saving throw to stop sneezing.");
    expect(e.activity).toMatchObject({
      rangeSelf: true,
      overrideTarget: true,
      data: { target: { affects: { type: "creature", special: "Beast or plant" }, template: { type: "radius", size: "20" } } },
    });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(AttractivePollen, "Attractive Pollen", "The test plant smells sweet.").activity).toBeNull();
  });
});

describe("YellowMuskCreeper YellowMusk", () => {
  it("is a self emanation on the creature kind the text names", () => {
    const e = feature(YellowMusk, "Yellow Musk", "The test vine's scent targets all goblins within 20 feet of it, which roll a DC 10 Wisdom saving throw.");
    expect(e.activity).toMatchObject({
      rangeSelf: true,
      data: { target: { affects: { type: "creature", special: "Goblins" }, template: { type: "radius", size: "20" } } },
    });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(YellowMusk, "Yellow Musk", "The test vine smells.").activity).toBeNull();
  });
});

describe("ArtusCimber RingOfWinter", () => {
  it("places no area for an object's size limit", () => {
    expect(feature(RingOfWinter, "Ring of Winter", "The test ring makes a snowman, which must be able to fit inside a 5-foot cube.").activity).toEqual({ noTemplate: true });
    expect(feature(RingOfWinter, "Ring of Winter", "The test ring is cold.").activity).toBeNull();
  });
});

describe("Dybbuk ViolateCorpse", () => {
  it("is a bonus action while possessing a corpse, saved against by the kinds that see it", () => {
    const e = feature(ViolateCorpse, "Violate Corpse", "Puppet. The test spirit can use a bonus action while it is possessing a corpse to make the body dance a jig. Any goblin that sees this behavior must roll a DC 10 Wisdom saving throw.");
    expect(e.activity).toMatchObject({
      activationType: "bonus",
      activationCondition: "While possessing a corpse",
      data: { target: { affects: { type: "creature", special: "Goblin that sees the corpse's behavior" } } },
    });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(ViolateCorpse, "Violate Corpse", "The test spirit wails.").activity).toBeNull();
  });
});

describe("Zindar DragonWings", () => {
  it("gives the flying speed until the wings are dismissed", () => {
    const e = feature(DragonWings, "Dragon Wings", "As a bonus action, the test sorcerer grows wings, gaining a flying speed of 40 feet until he dismisses them as a bonus action.");
    expect(e.activity).toMatchObject({ targetSelf: true, activationType: "bonus" });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0].changes?.[0]).toMatchObject({ key: "system.attributes.movement.speeds.fly", value: "40" });
    expect(e.effects[0].options).toMatchObject({ durationSeconds: null });
  });

  it("leaves other wording to the parser", () => {
    expect(feature(DragonWings, "Dragon Wings", "The test sorcerer has wings.").effects).toEqual([]);
  });
});

describe("Orthon InfernalCrossbow", () => {
  it("puts the attack back to its hit and gives each daily option its own use", async () => {
    const e = feature(InfernalCrossbow, "Infernal Crossbow", "Hit: 7 (1d10 + 2) piercing damage, plus one of the following effects: 1. Spark (1/Day). The target takes 3 (1d6) fire damage. 2. Fizz. Nothing happens. 3. Freeze (1/Day). The target must roll a DC 10 Constitution saving throw or be blinded until the end of the test bow's next turn.");
    const attack: Record<string, any> = {
      type: "attack",
      damage: { includeBase: true, parts: [{ number: 1, denomination: 6 }] },
      target: { template: { type: "radius", size: "20" }, affects: { count: "" } },
      consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] },
      behaviors: [{ type: "ddbDisplay" }],
    };
    const spark: Record<string, any> = { name: "1. Spark (1/Day)", type: "save", consumption: { targets: [] }, damage: { onSave: "none", parts: [{ number: 1 }] } };
    const plain: Record<string, any> = { name: "2. Fizz", type: "save", consumption: { targets: [] } };
    const freeze: Record<string, any> = { name: "3. Freeze (1/Day)", type: "save", consumption: { targets: [] }, damage: { onSave: "none", parts: [] } };
    const blinded: Record<string, any> = { statuses: ["blinded"], duration: { value: 3600, units: "seconds" } };
    e.document = { system: { activities: { attack, spark, plain, freeze }, uses: { max: "1", recovery: [{ period: "day", type: "recoverAll" }] } }, effects: [blinded] };
    await e.cleanup();
    expect(attack.damage).toMatchObject({ includeBase: true, parts: [] });
    expect(attack.target).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
    expect(attack.consumption.targets).toEqual([]);
    expect(attack.behaviors).toEqual([]);
    expect(spark.uses).toMatchObject({ max: "1", recovery: [{ period: "day" }] });
    expect(spark.consumption.targets).toMatchObject([{ type: "activityUses", value: "1" }]);
    expect(freeze.uses).toMatchObject({ max: "1" });
    expect(freeze.consumption.targets).toMatchObject([{ type: "activityUses", value: "1" }]);
    // the damage before the save lands whatever the save; a bolt with no such damage keeps its own
    expect(spark.damage.onSave).toBe("full");
    expect(freeze.damage.onSave).toBe("none");
    expect(blinded.duration).toMatchObject({ expiry: "sourceEnd", value: null });
    expect(plain.uses).toBeUndefined();
    expect(e.document.system.uses).toMatchObject({ max: "", recovery: [] });
    expect(e.additionalActivities).toEqual([]);
  });

  it("moves a daily option's target-only damage out of the save its area makes", async () => {
    const e = feature(InfernalCrossbow, "Infernal Crossbow", "Hit: 7 (1d10 + 2) piercing damage, plus one of the following effects: 1. Glare (1/Day). The target takes 3 (1d6) radiant damage. In addition, the target and each creature within 10 feet of it must succeed on a DC 10 Dexterity saving throw or be blinded until the end of the test bow's next turn. 2. Fizz. Nothing happens.");
    expect(e.keepParsedActivities).toBe(true);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Glare Damage", id: "ddbOrthonBoltDm1", type: "damage" });
    expect(extra.init?.id).toHaveLength(16);
    expect(extra.build?.damageParts).toMatchObject([{ number: 1, denomination: 6, types: ["radiant"] }]);
    expect(extra.build?.targetOverride?.affects).toMatchObject({ type: "creature", count: "1" });
    const attack: Record<string, any> = { type: "attack", damage: { parts: [] }, consumption: { targets: [] } };
    const glare: Record<string, any> = { name: "1. Glare (1/Day)", type: "save", consumption: { targets: [] }, damage: { onSave: "none", parts: [{ number: 1 }] } };
    e.document = { system: { activities: { attack, glare }, uses: {} }, effects: [] };
    await e.cleanup();
    expect(glare.damage).toMatchObject({ onSave: "none", parts: [] });
    expect(glare.uses).toMatchObject({ max: "1" });
  });
});

describe("Acererak InvokeCurse", () => {
  it("adds the curse's vulnerability to the parser's Cursed effect", async () => {
    const e = feature(InvokeCurse, "Invoke Curse", "The test lich hexes a foe. Until the curse is ended, the target glows faintly and has vulnerability to cold damage.");
    const curse: Record<string, any> = { statuses: ["cursed"], system: { changes: [] } };
    e.document = { system: { activities: {} }, effects: [curse] };
    await e.cleanup();
    expect(curse.system.changes).toMatchObject([{ key: "system.traits.dv.value", value: "cold" }]);
  });

  it("leaves other wording alone", async () => {
    const e = feature(InvokeCurse, "Invoke Curse", "The test lich curses one creature.");
    const curse: Record<string, any> = { statuses: ["cursed"], system: { changes: [] } };
    e.document = { system: { activities: {} }, effects: [curse] };
    await e.cleanup();
    expect(curse.system.changes).toEqual([]);
  });
});

describe("Hlam QuiveringPalm", () => {
  const text = "Test Strike. Hit: a save follows. On a failed save, the target is reduced to 0 hit points. On a successful save, the target takes 11 (2d10) necrotic damage. Nothing more happens.";

  it("moves the damage off the hit and the save onto its own success activity", async () => {
    const e = feature(QuiveringPalm, "Quivering Palm", text);
    expect(e.keepParsedActivities).toBe(true);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Damage on a Successful Save", id: "ddbQuiverPalmSuc", type: "damage" });
    expect(extra.init?.id).toHaveLength(16);
    expect(extra.build?.damageParts).toMatchObject([{ number: 2, denomination: 10, types: ["necrotic"] }]);
    const attack: Record<string, any> = { type: "attack", damage: { parts: [{ number: 2, denomination: 10 }] } };
    const save: Record<string, any> = { type: "save", damage: { onSave: "none", parts: [{ number: 2, denomination: 10 }] } };
    e.document = { system: { activities: { attack, save } }, effects: [] };
    await e.cleanup();
    expect(attack.damage.parts).toEqual([]);
    expect(save.damage.parts).toEqual([]);
  });

  it("leaves an ordinary save-for-half touch alone", async () => {
    const e = feature(QuiveringPalm, "Quivering Palm", "Test Strike. Hit: a save, taking 11 (2d10) necrotic damage on a failure, or half on a success.");
    expect(e.additionalActivities).toEqual([]);
    const save: Record<string, any> = { type: "save", damage: { onSave: "half", parts: [{ number: 2 }] } };
    e.document = { system: { activities: { save } }, effects: [] };
    await e.cleanup();
    expect(save.damage.parts).toHaveLength(1);
  });
});

describe("Valetta Dragonborn", () => {
  it("gives a breath that returns on a short or long rest one use", () => {
    const e = feature(Dragonborn, "Dragonborn", "He can use his action to exhale a 5-foot-wide, 30-foot line of fire (but can't do this again until he finishes a short or long rest); each creature in the line must make a DC 10 Dexterity saving throw.");
    expect(e.activity).toMatchObject({ addItemConsume: true, rangeSelf: true });
    expect(e.override?.uses).toMatchObject({ max: "1", recovery: [{ period: "sr", type: "recoverAll" }] });
  });

  it("changes nothing without the rest limit", () => {
    const e = feature(Dragonborn, "Dragonborn", "He can use his action to exhale a 30-foot line of fire.");
    expect(e.activity).toBeNull();
    expect(e.override).toBeNull();
  });
});

describe("DeformedDuergar Deformed", () => {
  const deformed = (text: string) => makeEnricherData(Deformed, { name: "Deformed", actions: null, ddbParser: { strippedHtml: text } });

  it("reads the conditions after the Perception clause and adds Perception advantage", () => {
    const e = deformed("Test Trait. The test dwarf has advantage on Wisdom (Perception) checks, and on saving throws against being charmed, stunned, or knocked unconscious.");
    expect(e.saveAdvantageStatuses).toEqual(["charmed", "stunned", "unconscious"]);
    const names = e.effects.map((effect) => effect.name);
    expect(names).toEqual(["Deformed", "Deformed: Perception"]);
    expect(e.effects[1].changes?.[0].key).toBe("system.skills.prc.roll.mode");
  });

  it("builds nothing when the text names neither", () => {
    const e = deformed("Deformed. Its limbs are twisted.");
    expect(e.effects).toEqual([]);
  });
});

describe("KaevjaCynavern ElementalGem", () => {
  it("summons an earth elemental when the gem is broken", () => {
    const e = feature(ElementalGem, "Elemental Gem", "Test Gem. The test sage breaks the elemental gem, summoning an earth elemental.");
    expect(e.type).toBe("summon");
    expect(e.creatures).toEqual([{ name: "Earth Elemental", count: "1", ddbId: e.is2024 ? 5194980 : 16853 }]);
    expect((e.activity?.data as Partial<I5eSummonActivity>)?.profiles).toHaveLength(1);
    expect(e.activity?.addItemConsume).toBe(true);
    expect(e.override?.uses).toMatchObject({ max: "1", recovery: [] });
  });

  it("changes nothing for a gem that summons nothing", () => {
    const e = feature(ElementalGem, "Elemental Gem", "Elemental Gem. The mage carries a gem worth 500 gp.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
  });
});

describe("VictoroCassalanter CloakOfShadows", () => {
  it("turns the wearer invisible until the end of its next turn, with no concentration", () => {
    const e = feature(CloakOfShadows, "Cloak of Shadows", "Test Cloak (2/Day). The test duelist becomes invisible until the end of his next turn, or sooner if he makes an attack or casts a spell.");
    expect(e.activity).toMatchObject({ targetSelf: true, noTemplate: true });
    const [effect] = e.effects;
    expect(effect.statuses).toEqual(["Invisible"]);
    expect(effect.options?.expiry).toBe("sourceEnd");
    expect(effect.daeSpecialDurations).toEqual(["1Attack", "1Spell"]);
    expect(effect.midiProperties).toBeUndefined();
  });
});

describe("HalasterBlackcloak ArcaneRecovery", () => {
  it("is a short rest activation, so it shows on the rest card", () => {
    const e = feature(ArcaneRecovery, "Arcane Recovery", "Test Recovery (1/Day). When she finishes a short rest, the test sage recovers her spell slots.");
    expect(e.activity).toMatchObject({ activationType: "shortRest", activationCondition: "When she finishes a short rest, the test sage recovers her spell slots.", targetSelf: true });
  });

  it("leaves a recovery with no rest trigger alone", () => {
    expect(feature(ArcaneRecovery, "Arcane Recovery", "Test Recovery. The test sage recovers a spell slot.").activity).toBeNull();
  });
});

describe("Yagnoloth LifeLeech", () => {
  it("lands the damage whatever the save when the save gates only the maximum reduction", async () => {
    const e = feature(YagnolothLifeLeech, "Life Leech", "Test Leech. The target takes 9 (2d8) necrotic damage. The target must succeed on a DC 12 Constitution saving throw, or its hit point maximum is reduced by the damage taken.");
    const save: Record<string, any> = { type: "save", damage: { onSave: "none", parts: [{ number: 2 }] } };
    e.document = { system: { activities: { save } }, effects: [] };
    await e.cleanup();
    expect(save.damage.onSave).toBe("full");
  });

  it("leaves a save that decides the damage alone", async () => {
    const e = feature(YagnolothLifeLeech, "Life Leech", "Test Leech. The target must succeed on a DC 12 Constitution saving throw or take 9 (2d8) necrotic damage.");
    const save: Record<string, any> = { type: "save", damage: { onSave: "none", parts: [{ number: 2 }] } };
    e.document = { system: { activities: { save } }, effects: [] };
    await e.cleanup();
    expect(save.damage.onSave).toBe("none");
  });
});

describe("SlitheringTracker LifeLeech", () => {
  it("reads the grappled target's damage as a turn-start roll, not the save's", () => {
    const e = feature(TrackerLifeLeech, "Life Leech", "Test Leech. One creature must succeed on a DC 12 Dexterity saving throw or be grappled. In addition, the grappled target takes 9 (2d8) necrotic damage at the start of each of its turns.", { isSave: true });
    expect(e.split?.initial).toEqual([]);
    expect(e.split?.ongoing).toHaveLength(1);
  });
});

describe("Zegana PrimeSpeakersTrident", () => {
  it("puts the attack back to its hit and leaves the boom on the save", async () => {
    const e = feature(PrimeSpeakersTrident, "Prime Speaker's Trident", "Hit: 7 (1d6 + 4) piercing damage, and the trident emits a thunderous boom. A save follows.");
    const attack: Record<string, any> = { type: "attack", damage: { includeBase: true, parts: [{ number: 1, denomination: 8 }] }, target: { template: { type: "cube", size: "15" } }, behaviors: [{ type: "ddbDisplay" }] };
    const save: Record<string, any> = { type: "save", damage: { parts: [{ number: 1, denomination: 8 }] }, target: { template: { type: "cube", size: "15" } } };
    e.document = { system: { activities: { attack, save } }, effects: [] };
    await e.cleanup();
    expect(attack.damage).toMatchObject({ includeBase: true, parts: [] });
    expect(attack.target).toMatchObject({ template: { type: "" }, affects: { type: "creatureOrObject", count: "1" } });
    expect(attack.behaviors).toEqual([]);
    expect(save.damage.parts).toHaveLength(1);
    expect(save.target.template.type).toBe("cube");
  });

  it("leaves a plain trident alone", async () => {
    const e = feature(PrimeSpeakersTrident, "Prime Speaker's Trident", "Hit: 7 (1d6 + 4) piercing damage.");
    const attack: Record<string, any> = { type: "attack", damage: { parts: [{ number: 1 }] } };
    e.document = { system: { activities: { attack } }, effects: [] };
    await e.cleanup();
    expect(attack.damage.parts).toHaveLength(1);
  });
});

describe("Wurm EarthTremors", () => {
  const text = "Test Tremors. Creatures nearby save or take 7 (2d6) bludgeoning damage. Any structure or object nearby takes 7 (2d6) force damage.";

  it("moves the object damage off the creature save into its own activity", async () => {
    const e = feature(EarthTremors, "Earth Tremors", text);
    expect(e.keepParsedActivities).toBe(true);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Structures and Objects", id: "ddbEarthTremorOb", type: "damage" });
    expect(extra.init?.id).toHaveLength(16);
    expect(extra.build?.damageParts).toMatchObject([{ number: 2, denomination: 6, types: ["force"] }]);
    expect(extra.build?.targetOverride?.affects).toMatchObject({ type: "object" });
    const save: Record<string, any> = { type: "save", damage: { parts: [{ number: 2, denomination: 6, types: ["bludgeoning"] }, { number: 2, denomination: 6, types: ["force"] }] } };
    e.document = { system: { activities: { save } }, effects: [] };
    await e.cleanup();
    expect(save.damage.parts).toMatchObject([{ types: ["bludgeoning"] }]);
  });

  it("changes nothing without the object sentence", () => {
    const e = feature(EarthTremors, "Earth Tremors", "Test Tremors. Any creature nearby must succeed on a DC 12 Dexterity saving throw or fall prone.");
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("GalvanicBlastseeker GalvanicOvercast", () => {
  const text = "Test Overcast. It rolls a die. On an odd number, it takes 4 (1d8) force damage. On an even number, the spell deals 4 (1d8) lightning damage to failing targets.";

  it("keeps the even roll's damage on the parsed activity and adds the odd roll's backlash on the caster", () => {
    const e = feature(GalvanicOvercast, "Galvanic Overcast", text);
    expect(e.activity).toMatchObject({ name: "Even Number: Extra Damage", removeDamageParts: true, damageParts: [{ number: 1, denomination: 8, types: ["lightning"] }] });
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Odd Number: Backlash", id: "ddbGalvanicOddBk", type: "damage" });
    expect(extra.init?.id).toHaveLength(16);
    expect(extra.build?.damageParts).toMatchObject([{ number: 1, denomination: 8, types: ["force"] }]);
    expect(extra.build?.targetOverride?.affects).toMatchObject({ type: "self" });
    // either roll spends the recharge
    expect(extra.build?.generateConsumption).toBe(true);
    expect(extra.build?.consumptionOverride?.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(extra.overrides?.noConsumeTargets).toBeUndefined();
  });

  it("changes nothing without both rolls", () => {
    const e = feature(GalvanicOvercast, "Galvanic Overcast", "Test Overcast. The spell deals 4 (1d8) extra lightning damage.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("BlistercoilWeird FormOfFireAndWater", () => {
  it("triggers the first burn on entering a space and leaves the ongoing burn to the parser", () => {
    const e = feature(FormOfFireAndWater, "Form of Fire and Water", "Test Form. The first time the weird enters another creature's space on a turn, it burns.");
    expect(e.activity).toMatchObject({ primaryOnly: true, name: "Enter Space", activationType: "special", activationCondition: "The first time the weird enters another creature's space on a turn", data: { range: { units: "touch" } } });
    expect(e.additionalActivities ?? []).toEqual([]);
  });

  it("changes nothing without the entry trigger", () => {
    expect(feature(FormOfFireAndWater, "Form of Fire and Water", "Test Form. It can squeeze through narrow spaces.").activity).toBeNull();
  });
});

describe("BloodWitch BloodWitchDance", () => {
  it("is a bonus action", () => {
    expect(feature(BloodWitchDance, "Blood Witch Dance", "Test Dance. The test witch can use a bonus action to move a cursed creature.").activity).toMatchObject({ activationType: "bonus" });
    expect(feature(BloodWitchDance, "Blood Witch Dance", "Test Dance. A cursed creature moves.").activity).toBeNull();
  });
});

describe("BattleforceAngel BattlefieldInspiration", () => {
  it("gives up to three creatures the die until the end of the source's next turn", () => {
    const e = feature(BattlefieldInspiration, "Battlefield Inspiration", "Test Inspiration. It chooses up to three creatures within 30 feet. Each can add a d4 to its attack rolls and saving throws.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "3", noTemplate: true, data: { range: { value: "30", units: "ft" } } });
    const [ac5e, plain] = e.effects;
    expect(ac5e).toMatchObject({ ac5eOnly: true, options: { expiry: "sourceEnd" } });
    expect(ac5e.ac5eChanges?.map((change) => change.value)).toEqual([
      expect.stringContaining("bonus=1d4; optin;"),
      expect.stringContaining("bonus=1d4; optin;"),
    ]);
    expect(plain).toMatchObject({ ac5eNever: true });
    expect(plain.changes).toHaveLength(2);
  });

  it("changes nothing without the die", () => {
    const e = feature(BattlefieldInspiration, "Battlefield Inspiration", "Test Inspiration. The test angel shouts.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("Reckoner FirstStrike", () => {
  it("gives advantage on initiative", () => {
    const e = makeEnricherData(FirstStrike, { name: "First Strike", actions: null, ddbParser: { strippedHtml: "First Strike. The test golem has advantage on initiative rolls." } });
    expect(e.effects.map((effect) => effect.changes?.[0].key)).toEqual(["system.attributes.init.roll.mode"]);
  });
});

describe("NivMizzet LocusOfTheFiremind", () => {
  it("gives advantage on concentration saves", () => {
    const e = feature(LocusOfTheFiremind, "Locus of the Firemind", "Test Locus. The test dragon can maintain concentration on two spells. It has advantage on saving throws to maintain concentration on spells.");
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0].options?.transfer).toBe(true);
    expect(e.effects[0].changes?.[0].key).toBe("system.attributes.concentration.roll.mode");
  });

  it("changes nothing without the advantage", () => {
    expect(feature(LocusOfTheFiremind, "Locus of the Firemind", "Test Locus. It thinks quickly.").effects).toEqual([]);
  });
});

describe("MasterOfCruelties FeedOnTheCrowd", () => {
  it("adds the advantage until the end of the master's next turn", () => {
    const e = feature(FeedOnTheCrowd, "Feed on the Crowd", "Test Feed. It has advantage on all attack rolls, ability checks, and saving throws until the end of its next turn.");
    const [effect] = e.effects;
    expect(effect.options?.expiry).toBe("sourceEnd");
    expect(effect.changes).toHaveLength(3);
  });

  it("changes nothing without the advantage", () => {
    expect(feature(FeedOnTheCrowd, "Feed on the Crowd", "Test Feed. The test fiend gains 5 temporary hit points.").effects).toEqual([]);
  });
});

describe("Trostani VoiceOfLife", () => {
  it("grants the temporary hit points to one creature in range", () => {
    const e = feature(VoiceOfLife, "Voice of Life", "Test Voice. It bestows 5 temporary hit points on another creature within 60 feet. Other Option. It sings.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "1", data: { range: { value: "60" }, healing: { bonus: "5", types: ["temphp"] } } });
  });

  it("changes nothing without the grant", () => {
    expect(feature(VoiceOfLife, "Voice of Life", "Voice of Life. The test dryad sings.").type).toBeNull();
  });
});

describe("CinderslagElemental MoltenForm", () => {
  const text = "Test Form. A creature it enters takes 3 (1d6) fire damage and saves or is restrained. A creature that starts its turn restrained in this way takes 3 (1d6) fire damage.";

  it("moves the restrained creature's later burn off the entry save to a turn-start activity", async () => {
    const e = feature(MoltenForm, "Molten Form", text);
    expect(e.keepParsedActivities).toBe(true);
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Restrained: Start of Turn", id: "ddbMoltenFormTrn", type: "damage" });
    expect(extra.init?.id).toHaveLength(16);
    expect(extra.build?.activationOverride).toMatchObject({ type: "turnStart" });
    expect(extra.build?.damageParts).toMatchObject([{ number: 1, denomination: 6, types: ["fire"] }]);
    const save: Record<string, any> = { type: "save", damage: { onSave: "full", parts: [{ number: 1, denomination: 6 }, { number: 1, denomination: 6 }] } };
    e.document = { system: { activities: { save } }, effects: [] };
    await e.cleanup();
    expect(save.damage.parts).toHaveLength(1);
  });

  it("changes nothing without the later burn", () => {
    expect(feature(MoltenForm, "Molten Form", "Test Form. A creature it enters takes 3 (1d6) fire damage.").additionalActivities).toEqual([]);
  });
});

describe("ObzedatGhost ForcedObedience", () => {
  it("gives the parser's speed effect and midi's marker the bow's end of the target's next turn", async () => {
    const e = feature(ForcedObedience, "Forced Obedience", "Test Bow. A target saves or bow until the end of its next turn. Until this bow ends, it can't take actions or reactions.");
    const speed: Record<string, any> = { name: "Forced Obedience: Speed 0", statuses: [], duration: { value: null, units: "seconds" } };
    const marker: Record<string, any> = { name: "No Reactions", img: MidiEffects.NO_REACTIONS_ICON, statuses: [], duration: { value: null, units: "seconds" } };
    const other: Record<string, any> = { name: "Something Else", duration: { value: null, units: "seconds" } };
    e.document = { system: { activities: {} }, effects: [speed, marker, other] };
    await e.cleanup();
    expect(speed.duration.expiry).toBe("targetEnd");
    expect(speed.statuses).toEqual(["incapacitated"]);
    expect(marker.duration.expiry).toBe("targetEnd");
    expect(marker.statuses).toEqual([]);
    expect(other.duration.expiry).toBeUndefined();
  });
});

describe("MaryGreymalkin FeyPresence", () => {
  it("offers Frightened beside the parser's Charmed until the end of her next turn", () => {
    const e = feature(FeyPresence, "Fey Presence", "Test Presence. Each creature saves or become charmed or frightened by her (her choice) until the end of her next turn.");
    expect(e.effects).toMatchObject([{ name: "Status: Frightened", statuses: ["frightened"], options: { expiry: "sourceEnd" } }]);
    expect(e.activity).toMatchObject({ data: { midiProperties: { chooseEffects: true } } });
  });

  it("adds nothing to a single condition", () => {
    expect(feature(FeyPresence, "Fey Presence", "Test Presence. Each creature saves or become charmed.").effects).toEqual([]);
  });
});

describe("OozeFolk FragileBones and ClockworkKraken IndependentTentacles", () => {
  it("build no activity for a damage threshold trait", () => {
    expect(feature(FragileBones, "Fragile Bones", "Test Bones. Past every 3 damage, its walking speed is reduced by 10 feet.").type).toBe("none");
    expect(feature(IndependentTentacles, "Independent Tentacles", "Test Tentacles. Any test tentacle is destroyed if it takes more than 9 damage.").type).toBe("none");
  });

  it("keep the parser's activity for other wording", () => {
    expect(feature(FragileBones, "Fragile Bones", "Test Bones. It takes 5 damage.").type).toBeNull();
    expect(feature(IndependentTentacles, "Independent Tentacles", "Test Tentacles. It takes 20 damage.").type).toBeNull();
  });
});

describe("DonJonRaskin NotDeadYet", () => {
  it("applies attack advantage to himself until the end of his next turn", () => {
    const e = feature(NotDeadYet, "Not Dead Yet", "Test Yet. Once knocked out, the test captain stands back up and gains advantage on attack rolls until the end of his next turn.");
    expect(e.activity).toMatchObject({ targetType: "self", rangeSelf: true });
    expect(e.effects).toMatchObject([{ name: "Not Dead Yet", options: { expiry: "sourceEnd" } }]);
    expect(e.effects[0].changes).toEqual([ChangeHelper.ruleAdvantageChange("attack")]);
  });

  it("changes nothing without the advantage", () => {
    const e = feature(NotDeadYet, "Not Dead Yet", "Test Yet. The test captain stands back up.");
    expect(e.activity).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("PirateBosun CargoHauler and Sauriv FadingEyesight", () => {
  it("transfer the named check advantage and skill disadvantage", () => {
    const hauler = feature(CargoHauler, "Cargo Hauler", "Test Hauler. The test bosun has advantage on Strength checks.").effects;
    expect(hauler).toMatchObject([{ options: { transfer: true } }]);
    expect(hauler[0].changes).toEqual([ChangeHelper.advantageAbilityCheckChange("str")]);
    const eyesight = feature(FadingEyesight, "Fading Eyesight", "Test Eyesight. It has disadvantage on all Wisdom (Perception) checks.").effects;
    expect(eyesight).toMatchObject([{ options: { transfer: true } }]);
    expect(eyesight[0].changes).toEqual([ChangeHelper.disadvantageSkillChange("prc")]);
  });

  it("add nothing for other wording", () => {
    expect(feature(CargoHauler, "Cargo Hauler", "Test Hauler. It carries crates.").effects).toEqual([]);
    expect(feature(FadingEyesight, "Fading Eyesight", "Test Eyesight. Its sight fades.").effects).toEqual([]);
  });
});

describe("MrDory EyeOfCorruption", () => {
  it("adds the two vulnerabilities for 1 minute", () => {
    const [effect] = feature(EyeOfCorruption, "Eye of Corruption", "Test Eye. On a failed save, it takes damage and then gains vulnerability to both necrotic and poison damage for 1 minute.").effects;
    expect(effect.options).toMatchObject({ durationSeconds: 60 });
    expect(effect.changes).toEqual([ChangeHelper.damageVulnerabilityChange("necrotic"), ChangeHelper.damageVulnerabilityChange("poison")]);
  });
});

describe("SahuaginDeepDiver LightOfSekolah", () => {
  it("makes the save a radius around the diver", () => {
    const e = feature(LightOfSekolah, "Light of Sekolah", "Test Light. Any creature within 25 feet of the test diver that can see the light saves or is charmed.");
    expect(e.activity).toMatchObject({ rangeSelf: true, overrideTarget: true, data: { target: { template: { type: "radius", size: "25" }, affects: { type: "creature" } } } });
  });

  it("adds Incapacitated to the parser's Charmed effect", async () => {
    const e = feature(LightOfSekolah, "Light of Sekolah", "Test Light. A creature saves or is charmed. A creature charmed in this way is incapacitated.");
    const charmed: Record<string, any> = { name: "Status: Charmed", statuses: ["charmed"] };
    const other: Record<string, any> = { name: "Other", statuses: [] };
    e.document = { system: { activities: {} }, effects: [charmed, other] };
    await e.cleanup();
    expect(charmed.statuses).toEqual(["charmed", "incapacitated"]);
    expect(other.statuses).toEqual([]);
  });
});

describe("BullywugCroaker Roooooglog", () => {
  it("heals allies with the temporary hit points", () => {
    const e = feature(Roooooglog, "Rooooo-glog", "Test Song. Each ally within 30 feet that can hear it gains 10 temporary hit points.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ targetType: "ally", data: { healing: { bonus: "10", types: ["temphp"] } } });
  });

  it("changes nothing without the grant", () => {
    expect(feature(Roooooglog, "Rooooo-glog", "Test Song. It sings.").type).toBeNull();
  });
});

describe("BullywugRoyal CroakedDecree", () => {
  it("gives allies advantage on the first attack roll of their next turn", () => {
    const e = feature(CroakedDecree, "Croaked Decree", "Test Decree. Each ally that can hear it has advantage on its first attack roll on its next turn.");
    expect(e.activity).toMatchObject({ targetType: "ally" });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ daeSpecialDurations: ["1Attack"], options: { expiry: "targetEnd" } });
    expect(effect.changes).toEqual([ChangeHelper.ruleAdvantageChange("attack")]);
  });
});

describe("MonstrousPeryton WarpShadow", () => {
  const text = "Test Shadow. It chooses up to three creatures within 60 feet. Each must save or become cursed. While cursed, whenever it makes an attack roll, an ability check, or a saving throw, it must roll a d4 and subtract that number from the roll.";

  it("targets the chosen creatures without a template", () => {
    expect(feature(WarpShadow, "Warp Shadow", text).activity).toMatchObject({ targetType: "creature", targetCount: "3", noTemplate: true });
  });

  it("puts the die penalty on the parser's Cursed effect", async () => {
    const e = feature(WarpShadow, "Warp Shadow", text);
    const cursed: Record<string, any> = { name: "Status: Cursed", statuses: ["cursed"], system: { changes: [] } };
    e.document = { system: { activities: {} }, effects: [cursed] };
    await e.cleanup();
    expect(cursed.system.changes).toEqual(["attack", "check", "save"].map((category) => ChangeHelper.ruleBonusChange(category as TRuleChangeCategory, "-1d4")));
  });

  it("changes nothing without the penalty", () => {
    expect(feature(WarpShadow, "Warp Shadow", "Test Shadow. It chooses up to three creatures.").activity).toBeNull();
  });
});

describe("SkeletalJuggernaut FallingApart", () => {
  it("makes the hurt-only start of turn loss a special activation", () => {
    const e = feature(FallingApart, "Falling Apart", "Test Apart. When the test golem does not have all of its hit points at the start of its turn, it crumbles a little.");
    expect(e.activity).toMatchObject({ activationType: "special", activationCondition: "Start of its turn, while below its hit point maximum", overrideActivation: true });
  });

  it("changes nothing for other wording", () => {
    expect(feature(FallingApart, "Falling Apart", "Test Apart. It crumbles.").activity).toBeNull();
  });
});

describe("CurseCrossReference", () => {
  const ddbMonster = (specialTraitsDescription: string) => ({ ddbMonster: { source: { specialTraitsDescription, actionsDescription: "" } } });

  it("puts the curse trait's save penalty on the weapon's Cursed effect", async () => {
    const e = feature(CurseCrossReference, "Test Blade", "Test Blade. Hit: the target is cursed for 1 minute (see Test Curse).",
      ddbMonster("<p>Test Curse. Creatures that are cursed by the knight (see Test Blade) have Disadvantage on Wisdom and Intelligence saving throws.</p>"));
    const cursed: Record<string, any> = { name: "Status: Cursed", statuses: ["cursed"], system: { changes: [] } };
    const other: Record<string, any> = { name: "Other", statuses: [], system: { changes: [] } };
    e.document = { system: { activities: {} }, effects: [cursed, other] };
    await e.cleanup();
    expect(cursed.system.changes).toEqual([ChangeHelper.disadvantageAbilitySaveChange("wis"), ChangeHelper.disadvantageAbilitySaveChange("int")]);
    expect(other.system.changes).toEqual([]);
  });

  it("changes nothing when no trait names the weapon", async () => {
    const e = feature(CurseCrossReference, "Test Blade", "Test Blade. Hit: the target is cursed.", ddbMonster("<p>Test Curse. Creatures that are cursed by the knight (see Other Blade) have Disadvantage on Wisdom saving throws.</p>"));
    const cursed: Record<string, any> = { name: "Status: Cursed", statuses: ["cursed"], system: { changes: [] } };
    e.document = { system: { activities: {} }, effects: [cursed] };
    await e.cleanup();
    expect(cursed.system.changes).toEqual([]);
  });
});

describe("CheckSaveAdvantage", () => {
  it("transfers check and save advantage, noting a combat-only trait", () => {
    const [effect] = feature(CheckSaveAdvantage, "Tactical Discipline", "Test Discipline. The test soldier has advantage on all ability checks and saving throws made during combat.").effects;
    expect(effect.options).toMatchObject({ transfer: true, description: expect.stringContaining("during combat") });
    expect(effect.changes).toEqual([ChangeHelper.ruleAdvantageChange("check"), ChangeHelper.ruleAdvantageChange("save")]);
  });

  it("adds nothing for advantage limited to some rolls", () => {
    const e = feature(CheckSaveAdvantage, "Tactical Discipline", "Test Discipline. The test soldier has advantage on ability checks and saving throws made to avoid or end the grappled condition.");
    expect(e.effects).toEqual([]);
    expect(e.type).toBeNull();
  });
});

describe("Onyx DealingWithOnyx and RelativeSize, ClockworkBehir", () => {
  it("build no activity for rules the characters use", () => {
    expect(feature(DealingWithOnyx, "Dealing with Onyx", "The test cat cannot be overcome or killed by combat. A hit of 10 or more gives it disadvantage.").type).toBe("none");
    expect(feature(ClockworkBehir, "Clockwork Behir", "Any character within 5 feet of the construct can use an action to attempt a DC 9 Dexterity check. On a success, it takes 5 damage.").type).toBe("none");
    expect(feature(DealingWithOnyx, "Dealing with Onyx", "It takes 10 damage.").type).toBeNull();
  });

  it("gives immunity to all damage and check and save advantage", () => {
    const [effect] = feature(RelativeSize, "Relative Size", "Any damage the test cat would take is reduced to 0. She has advantage on ability checks and saving throws.").effects;
    expect(effect.options).toMatchObject({ transfer: true });
    expect(effect.changes).toEqual([
      ChangeHelper.addChange("ALL", 20, "system.traits.di.value"),
      ChangeHelper.ruleAdvantageChange("check"),
      ChangeHelper.ruleAdvantageChange("save"),
    ]);
  });
});

describe("KegRobot HotOilSpray and Hollyphant TrumpetOfBlasting", () => {
  it("keeps only the failed save's damage and adds Prone", () => {
    const e = feature(HotOilSpray, "Hot Oil Spray", "Each creature makes a DC 9 Dexterity saving throw. On a failed save, a creature takes 5 (1d6 + 2) fire damage and falls prone. Later it takes an additional 2 (1d4) fire damage.");
    expect(e.activity).toMatchObject({ data: { damage: { onSave: "half", parts: [{ number: 1, denomination: 6, bonus: "2", types: ["fire"] }] } } });
    expect(e.effects).toMatchObject([{ statuses: ["prone"] }]);
  });

  it("drops the objects' damage", () => {
    const e = feature(TrumpetOfBlasting, "Trumpet of Blasting", "Each creature makes a DC 9 Constitution saving throw. On a failed save, a creature takes 7 (2d6) thunder damage. Nonmagical objects in the cone take 14 (4d6) thunder damage.");
    expect(e.activity).toMatchObject({ data: { damage: { parts: [{ number: 2, denomination: 6, types: ["thunder"] }] } } });
    expect((e.activity?.data as { damage?: { parts?: unknown[] } } | undefined)?.damage?.parts).toHaveLength(1);
  });
});

describe("BlackGauntletOfBane AuraOfTerror", () => {
  it("gives enemies in the emanation disadvantage unless immune to Frightened", () => {
    const e = feature(AuraOfTerror, "Aura of Terror", "Test Aura. When a hostile creature within 10 feet of the test knight makes an attack roll or a saving throw, it has disadvantage on the roll. Creatures immune to the frightened condition are immune to this trait too.");
    expect(e.activity).toMatchObject({ targetType: "enemy", data: { target: { template: { type: "radius", size: "10" } } } });
    const conditions = { o: "NOR", v: [{ k: "traits.ci.value", o: "has", v: "frightened" }] } as IEffectChangeFilter;
    expect(e.effects[0].changes).toEqual([
      ChangeHelper.ruleDisadvantageChange("attack", { conditions }),
      ChangeHelper.ruleDisadvantageChange("save", { conditions }),
    ]);
  });
});

describe("IronConsul VoiceOfCommand", () => {
  it("targets the chosen allies in range without a template", () => {
    expect(feature(VoiceOfCommand, "Voice of Command", "Test Voice. The test consul selects up to three allies within 60 feet of it.").activity)
      .toMatchObject({ targetType: "ally", targetCount: "3", noTemplate: true, rangeValue: 60, overrideRange: true });
  });
});

describe("Matalotok", () => {
  const text = "Hit: 13 (2d8 + 4) bludgeoning damage. On impact the test hammer emits a burst of frost that deals 7 (2d6) cold damage to each creature within 20 feet of it.";

  it("keeps the attack on one target and adds the burst around the wielder", () => {
    for (const Enricher of [Matalotok, KostchtchieMatalotok]) {
      const e = feature(Enricher, "Matalotok (Warhammer)", text);
      expect(e.activity).toMatchObject({ targetCount: "1", noTemplate: true });
      const [burst] = e.additionalActivities;
      expect(burst.init).toMatchObject({ type: "damage" });
      expect(burst.build).toMatchObject({
        damageParts: [{ number: 2, denomination: 6, types: ["cold"] }],
        targetOverride: { template: { type: "radius", size: "20" } },
        rangeOverride: { units: "self" },
      });
    }
  });

  it("changes nothing without the burst", () => {
    expect(feature(Matalotok, "Matalotok (Warhammer)", "Hit: 13 (2d8 + 4) bludgeoning damage.").additionalActivities).toEqual([]);
  });
});

describe("ArkhanTheCruel HandOfVecna", () => {
  it("makes the charges the feature's uses, regained at dawn", () => {
    const e = feature(HandOfVecna, "Hand of Vecna", "Test Hand. This relic has 6 charges and regains 1d4 + 2 expended charges daily at dawn. Its bearer can cast the following spells from it by expending charges: hold person (2 charges).");
    expect(e.override).toMatchObject({ uses: { max: "6", recovery: [{ period: "dawn", type: "formula", formula: "1d4 + 2" }] } });
  });

  it("changes nothing without the spells and charges", () => {
    expect(feature(HandOfVecna, "Hand of Vecna", "Test Hand. It has 6 charges and regains 1d4 + 2 expended charges daily at dawn.").override).toBeNull();
    expect(feature(HandOfVecna, "Hand of Vecna", "Test Hand. It is withered.").override).toBeNull();
  });
});

describe("ReaperOfBhaal ShroudSelf", () => {
  it("ends the invisibility at the start of the reaper's next turn", () => {
    const e = makeEnricherData(ShroudSelf, {
      name: "Shroud Self",
      actions: null,
      ddbParser: { strippedHtml: "The test reaper magically turns invisible until the start of its next turn.", actionData: { damageParts: [] } },
    });
    e.document = { system: { activities: {} }, effects: [] };
    expect(e.effects.length).toBeGreaterThan(0);
    expect(e.effects.every((effect) => effect.options?.expiry === "sourceStart")).toBe(true);
    expect(e.effects.every((effect) => effect.midiProperties?.concentration === false)).toBe(true);
    expect(e.effects.every((effect) => effect.daeSpecialDurations?.join() === "1Attack,1Spell,DamageDealt")).toBe(true);
  });
});

describe("AbilitySaveAdvantage", () => {
  it("transfers advantage on the named abilities' saves", () => {
    const [effect] = feature(AbilitySaveAdvantage, "Dual Mind", "Test Mind. The test seer has advantage on Intelligence and Wisdom saving throws.").effects;
    expect(effect.options).toMatchObject({ transfer: true });
    expect(effect.changes).toEqual([ChangeHelper.advantageAbilitySaveChange("int"), ChangeHelper.advantageAbilitySaveChange("wis")]);
  });

  it("adds nothing for a limited advantage", () => {
    expect(feature(AbilitySaveAdvantage, "Dual Mind", "Test Mind. The test seer has advantage on Wisdom saving throws against being charmed.").effects).toEqual([]);
  });
});

describe("Generic ViciousMockery", () => {
  const mockery = (text: string) => makeEnricherData(MonsterViciousMockery, {
    name: "Vicious Mockery (Cantrip)",
    actions: null,
    ddbParser: { strippedHtml: text, actionData: { damageParts: [] } },
  });

  it("adds the spell's attack disadvantage only for that wording", () => {
    expect(mockery("On a failed save the test target takes 2 (1d4) psychic damage, with disadvantage on the next attack roll before its next turn ends.").effects)
      .toMatchObject([{ name: "Vicious Mockery", options: { expiry: "targetEnd" }, daeSpecialDurations: ["1Attack"] }]);
    expect(mockery("On a failed save the test target takes 2 (1d4) psychic damage, with disadvantage on the next attack roll before its next turn ends.").effects[0].changes)
      .toContainEqual(ChangeHelper.ruleDisadvantageChange("attack"));
    expect(mockery("On a failed save the test target takes 2 (1d4) psychic damage, with disadvantage on the next attack roll before its next turn ends.").activity)
      .toEqual({ targetType: "creature", targetCount: "1" });
    expect(mockery("The target saves or takes 2 (1d4) psychic damage.").activity).toBeNull();
    expect(mockery("The target saves or takes 2 (1d4) psychic damage.").effects).toEqual([]);
  });
});

describe("SulKhatesh MasterOfMagic and MaddeningSecrets", () => {
  it("gives concentration save advantage", () => {
    const [effect] = feature(MasterOfMagic, "Master of Magic", "Test Magic. The test sage has advantage on Constitution saving throws to maintain concentration.").effects;
    expect(effect.changes).toEqual([ChangeHelper.concentrationRollModeChange(1)]);
  });

  it("keeps the save on one target and moves the burst to its own activity", () => {
    const e = feature(MaddeningSecrets, "Maddening Secrets", "The test sage picks a creature it can see within 40 feet of it. That creature saves or expends a spell slot and must deal 9 (2d8) force damage to each creature within 15 feet of it.");
    expect(e.activity).toMatchObject({ targetCount: "1", noTemplate: true, removeDamageParts: true });
    const [burst] = e.additionalActivities;
    expect(burst.build).toMatchObject({ damageParts: [{ number: 2, denomination: 8, types: ["force"] }], targetOverride: { template: { type: "radius", size: "15" } }, rangeOverride: { value: "40", units: "ft" } });
  });

  it("hints the template count and the mile range from the points sentence", () => {
    const e = feature(ArcaneCataclysm, "Arcane Cataclysm", "The test sage calls down light at four different points it can see within 2 miles of it. Each creature in a 10-foot-radius sphere centered on each point makes a DC 9 Dexterity saving throw.");
    expect(e.activity).toMatchObject({ rangeValue: 2, rangeType: "mi", data: { target: { template: { count: "4" } } } });
    expect(feature(ArcaneCataclysm, "Arcane Cataclysm", "Each creature in a 10-foot-radius sphere makes a DC 9 Dexterity saving throw.").activity).toBeNull();
  });
});

describe("RakTulkhesh WhirlwindOfWeapons", () => {
  it("reads the radius from the aura sentence and the damage from the turn sentence", () => {
    const e = feature(WhirlwindOfWeapons, "Whirlwind of Weapons", "An aura of test blades surrounds the test lord in a 15 foot radius. At the start of each of his turns, any other creature in the aura takes 7 (2d6) force damage.");
    expect(e.aura).toMatchObject({ radius: "15", edge: "start", parts: [{ number: 2, denomination: 6, types: ["force"] }] });
  });

  it("changes nothing without the aura sentence", () => {
    expect(feature(WhirlwindOfWeapons, "Whirlwind of Weapons", "At the start of each of his turns, it takes 7 (2d6) force damage.").aura).toBeNull();
  });
});

describe("RakTulkhesh SpawnedMeleeWeapon", () => {
  it("adds the hit's dice once more as critical damage", () => {
    const e = feature(SpawnedMeleeWeapon, "Spawned Melee Weapon", "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 9 (2d6 + 2) cold damage.");
    expect(e.activity).toEqual({ data: { damage: { critical: { bonus: "2d6[cold]" } } } });
    expect(feature(SpawnedMeleeWeapon, "Spawned Melee Weapon", "A test weapon with no hit line.").activity).toBeNull();
  });
});

describe("ZakyaRakshasa MartialProwess", () => {
  it("moves the extra damage off the save", () => {
    const e = feature(MartialProwess, "Martial Prowess (1/Turn)", "On a hit with a melee weapon, the attack deals an extra 7 (2d6) damage of the weapon's type, and the target makes a DC 9 Strength saving throw.");
    expect(e.activity).toMatchObject({ removeDamageParts: true });
    expect(e.additionalActivities[0].build).toMatchObject({ allowCritical: true, damageParts: [{ number: 2, denomination: 6, types: ["slashing", "piercing"] }] });
  });
});

describe("Generic CommandAlly", () => {
  it("targets the chosen allies and gives advantage on the one attack", () => {
    const e = feature(CommandAlly, "Warlord's Command", "The test warlord targets up to three allies that it can see within 20 feet of it. Each can make one weapon attack as a reaction and gains advantage on the attack roll.");
    expect(e.activity).toMatchObject({ targetType: "ally", targetCount: "3", rangeValue: 20 });
    expect(e.effects).toMatchObject([{ daeSpecialDurations: ["1Attack"], options: { expiry: "turnEnd" } }]);
    expect(e.effects[0].changes).toEqual([ChangeHelper.ruleAdvantageChange("attack")]);
  });

  it("reads a single ally and the melee attack wording", () => {
    const e = feature(CommandAlly, "Command Ally (Costs 2 Actions)", "The test captain targets one ally within 15 feet of it that hears the order. That ally can make one melee attack using its reaction, if available, and has advantage on the attack roll.");
    expect(e.activity).toMatchObject({ targetType: "ally", targetCount: "1", rangeValue: 15 });
    expect(e.effects).toMatchObject([{ name: "Command Ally" }]);
  });

  it("changes nothing when the ally gains no advantage", () => {
    const e = feature(CommandAlly, "Command Ally", "The test captain targets one ally within 15 feet of it that hears the order. That ally can make one weapon attack as a reaction.");
    expect(e.activity).toBeNull();
    expect(e.effects).toEqual([]);
  });
});

describe("Mite BloodBoilingHex", () => {
  it("takes the die off the hexed creature's attacks, checks and saves for the duration", () => {
    const e = feature(BloodBoilingHex, "Blood Boiling Hex", "The test imp curses a creature within 30 feet of it for 2 minutes. Each time the creature makes an attack roll, an ability check, or a saving throw, it must roll a d4 and subtract the number rolled from the d20 roll.");
    expect(e.activity).toEqual({ targetType: "creature", targetCount: "1" });
    const [effect] = e.effects;
    expect(effect.options).toMatchObject({ durationSeconds: 120 });
    expect(effect.changes).toContainEqual(ChangeHelper.signedAddChange("-1d4", 0, "system.rolls.attack.mwak.bonus"));
    expect(effect.changes).toContainEqual(ChangeHelper.signedAddChange("-1d4", 20, "system.rolls.ability.check.bonus"));
    expect(effect.changes).toContainEqual(ChangeHelper.signedAddChange("-1d4", 20, "system.rolls.ability.save.bonus"));
  });

  it("changes nothing without the penalty wording", () => {
    expect(feature(BloodBoilingHex, "Blood Boiling Hex", "The test imp curses a creature.").effects).toEqual([]);
  });
});

describe("Amble BalmOfTheSummerCourt", () => {
  const text = "As a bonus action the test druid picks a creature and can spend up to 3d8 of their die pool. The creature regains that many hit points. The druid regains all expended dice when they finish a long rest.";

  it("heals from the pool, one die per use, up to the stated limit", () => {
    const e = feature(BalmOfTheSummerCourt, "Balm of the Summer Court", text, { originalName: "Balm of the Summer Court (9d8)" });
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "3", data: { healing: { custom: { enabled: true, formula: "(@scaling)d8" } } } });
    expect(e.override).toEqual({ uses: { spent: 0, max: "9", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] } });
  });

  it("changes nothing when the pool's die does not match", () => {
    expect(feature(BalmOfTheSummerCourt, "Balm of the Summer Court", text, { originalName: "Balm of the Summer Court (9d6)" }).type).toBeNull();
  });
});

describe("Khargra EarthPhasing", () => {
  it("makes the action a utility and the damage an activity for when it ends in stone", () => {
    const e = feature(EarthPhasing, "Earth Phasing", "Until the end of its next turn, the test burrower can pass through stone. If it is inside stone when this ability ends, it takes 7 (2d6) force damage and is shunted out.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ removeDamageParts: true });
    expect(e.activity).toMatchObject({ data: { duration: { units: "spec", special: "Until the end of its next turn" } } });
    const [end] = e.additionalActivities;
    expect(end.build).toMatchObject({ damageParts: [{ number: 2, denomination: 6, types: ["force"] }] });
  });
});

describe("Moghadam InformationOverload", () => {
  it("gives the next attack against the target advantage", () => {
    const e = feature(InformationOverload, "Information Overload", "On a failure, the next attack roll made against the target before the end of the test sage's next turn has advantage.");
    expect(e.effects).toMatchObject([{ name: "Information Overload", daeSpecialDurations: ["isAttacked"], options: { expiry: "sourceEnd" } }]);
    expect(e.effects[0].midiChanges).toMatchObject([{ key: "flags.midi-qol.grants.advantage.attack.all", value: "1" }]);
    expect(e.effects[0].ac5eChanges).toMatchObject([{ key: "flags.automated-conditions-5e.grants.attack.advantage", value: "once" }]);
    expect(feature(InformationOverload, "Information Overload", "The target saves or takes 9 (2d8) psychic damage.").effects).toEqual([]);
  });
});

describe("Generic UpToTargets", () => {
  it("reads the count and range of the chosen creatures", () => {
    expect(feature(UpToTargets, "Test Blessing", "The test sprite targets up to five creatures within 40 feet of it that it can see.").activity)
      .toEqual({ targetType: "creature", targetCount: "5", noTemplate: true, rangeValue: 40, rangeType: "ft", overrideRange: true });
  });

  it("targets allies when the text names them", () => {
    expect(feature(UpToTargets, "Test Rally", "The test chief picks up to two allied kobolds within 30 feet that can hear it.").activity)
      .toMatchObject({ targetType: "ally", targetCount: "2", rangeValue: 30 });
  });

  it("changes nothing without a count", () => {
    expect(feature(UpToTargets, "Test Rally", "Each ally within 30 feet can make one attack.").activity).toBeNull();
  });
});

describe("GarShatterkeelNoncore UmberleesWake", () => {
  it("reads the placement range and how long the effects last", () => {
    const e = feature(UmberleesWake, "Umberlee's Wake", "A 20-foot radius sphere of surf rises at a point within range (90 ft.). Each creature in it saves or is slowed. These effects last for 10 minutes.");
    expect(e.activity).toEqual({
      rangeValue: 90,
      rangeType: "ft",
      overrideRange: true,
      data: { duration: { value: "10", units: "minute", special: "", override: true } },
    });
  });

  it("changes nothing without either", () => {
    expect(feature(UmberleesWake, "Umberlee's Wake", "Each creature nearby saves or is slowed.").activity).toBeNull();
  });
});

describe("EyeOfFearAndFlame rays", () => {
  it("gives a ray's save the 90 foot range its parent action picks the target in", () => {
    expect(feature(EyeOfFlame, "Eye of Flame", "The target makes a DC 12 Dexterity saving throw, taking 7 (2d6) fire damage on a failure.").activity)
      .toEqual({ primaryOnly: true, rangeValue: 90, rangeType: "ft", overrideRange: true });
  });
});

describe("Thessalar AlchemicalHomunculus", () => {
  it("aims the heal at a creature, used when mending is cast on the homunculus", () => {
    expect(feature(AlchemicalHomunculus, "Alchemical Homunculus", "If the mending spell is cast on it, the test familiar regains 1d6 hit points.").activity)
      .toMatchObject({ targetType: "creature", targetCount: "1", rangeType: "spec", rangeSpecial: "The homunculus the mending is cast on", activationCondition: "The mending spell is cast on the homunculus" });
    expect(feature(AlchemicalHomunculus, "Alchemical Homunculus", "The test familiar regains 1d6 hit points.").activity).toBeNull();
  });
});

describe("Generic BarbedHide", () => {
  it("names the grappler damage after the feature", () => {
    const e = feature(BarbedHide, "Bladed Hide", "At the start of each of its turns, the test hound deals 3 (1d6) slashing damage to any creature grappling it.");
    expect(e.type).toBe("damage");
    expect(e.activity).toMatchObject({ name: "Bladed Hide Damage", activationType: "turnStart" });
  });
});

describe("SahuaginWarlockOfUkotoaVariant SwordOfFathoms (the warlock's, inherited)", () => {
  it("incapacitates a choking target until the end of its next turn", () => {
    const e = feature(SwordOfFathoms, "Sword of Fathoms", "Hit: 4 (1d4 + 2) slashing damage, and a target that fails a save chokes, incapacitated until the end of its next turn.");
    expect(e.effects).toEqual([{ name: "Choking", statuses: ["Incapacitated"], activityTypesMatch: ["save"], options: { expiry: "targetEnd" } }]);
    expect(feature(SwordOfFathoms, "Sword of Fathoms", "Hit: 4 (1d4 + 2) slashing damage.").effects).toEqual([]);
  });
});

describe("AeorianAbsorber TailRay", () => {
  it("saves the one caster within range instead of an area", () => {
    expect(feature(TailRay, "Tail Ray", "If the spellcaster is within 40 feet of the test absorber, the caster makes a DC 12 Dexterity saving throw.").activity)
      .toEqual({ targetType: "creature", targetCount: "1", noTemplate: true, rangeValue: 40, rangeType: "ft", overrideRange: true });
  });

  it("changes nothing without the caster's range", () => {
    expect(feature(TailRay, "Tail Ray", "The caster makes a DC 12 Dexterity saving throw.").activity).toBeNull();
  });
});

describe("CoreSpawnEmissary CrystalSpores", () => {
  const text = "A 10-foot-radius cloud of dust extends out from the test spawn, and anything in it makes a DC 12 Constitution saving throw or is poisoned. A creature poisoned by the dust takes 5 (2d4) poison damage at the start of each of its turns.";

  it("asks for the save in the cloud with no damage, the auto Poisoned kept, and a turn-start poison activity", () => {
    const e = feature(CrystalSpores, "Crystal Spores", text);
    expect(e.clearAutoEffects).toBe(false);
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, rangeSelf: true, data: { target: { template: { type: "radius", size: "10" } } } });
    const [ongoing] = e.additionalActivities;
    expect(ongoing.build).toMatchObject({
      generateDamage: true,
      damageParts: [{ number: 2, denomination: 4, types: ["poison"] }],
      activationOverride: { type: "turnStart" },
    });
    expect(ongoing.build?.generateConsumption).not.toBe(true);
  });
});

describe("CoreSpawnSeer PsychedelicOrb", () => {
  it("reads a range printed without its unit", () => {
    expect(feature(PsychedelicOrb, "Psychedelic Orb", "The test seer hurls an orb at one creature it can see within 90 of it.").activity)
      .toEqual({ targetType: "creature", targetCount: "1", rangeValue: 90, rangeType: "ft", overrideRange: true });
  });

  it("changes nothing without the range", () => {
    expect(feature(PsychedelicOrb, "Psychedelic Orb", "The test seer hurls an orb at a creature.").activity).toBeNull();
  });
});

describe("ColossusOfAkros FlamesOfAkros", () => {
  const text = "Fire streams from the test statue toward up to two creatures within 60 feet of it. Each one rolls a DC 15 Dexterity saving throw, suffering 18 (4d8) fire damage if it fails. A failing creature also catches fire for 1 minute. When each of its turns ends, a burning creature repeats the saving throw. A failure deals 9 (2d8) fire damage, and a success puts the fire out.";

  it("gives the first save its own damage and the chosen targets, and the repeat a turn-end save", () => {
    const e = feature(FlamesOfAkros, "Flames of Akros", text);
    expect(e.activity).toMatchObject({
      primaryOnly: true, targetType: "creature", targetCount: "2", targetChoice: true, noTemplate: true,
      rangeValue: 60, rangeType: "ft", overrideRange: true, removeDamageParts: true,
      damageParts: [{ number: 4, denomination: 8, types: ["fire"] }],
    });
    const [burning] = e.additionalActivities;
    expect(burning.init).toMatchObject({ name: "Burning", id: "ddbFlamesAkrosBn", type: "save" });
    expect(burning.build).toMatchObject({
      saveOverride: { ability: ["dex"], dc: { formula: "15" } },
      damageParts: [{ number: 2, denomination: 8, types: ["fire"] }],
      onSave: "none",
      activationOverride: { type: "turnEnd" },
    });
    expect(e.effects).toMatchObject([{ name: "Burning", activityTypesMatch: ["save"], activityIdsExclude: ["ddbFlamesAkrosBn"], options: { durationSeconds: 60 } }]);
  });

  it("changes nothing without the targets", () => {
    const e = feature(FlamesOfAkros, "Flames of Akros", "Fire streams from the test statue. Each creature must make a DC 15 Dexterity saving throw, taking 18 (4d8) fire damage on a failed save.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

describe("EaterOfHope BreathOfHopelessness", () => {
  const text = "The test eater sighs, and those nearby roll a DC 12 Charisma saving throw. On a failed save, a creature suffers 13 (2d12) necrotic damage and a curse. While cursed, it suffers an extra 3 (1d6) necrotic damage whenever the test eater hits it.";

  it("keeps the save's own damage and rolls the curse's extra damage on its own", () => {
    const e = feature(BreathOfHopelessness, "Breath of Hopelessness", text);
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, damageParts: [{ number: 2, denomination: 12, types: ["necrotic"] }] });
    const [curse] = e.additionalActivities;
    expect(curse.init).toMatchObject({ name: "Cursed Damage", id: "ddbHopelessCurse", type: "damage" });
    expect(curse.build?.damageParts).toMatchObject([{ number: 1, denomination: 6, types: ["necrotic"] }]);
  });

  it("changes nothing without the curse's extra damage", () => {
    const e = feature(BreathOfHopelessness, "Breath of Hopelessness", "On a failed save, the target takes 13 (2d12) necrotic damage.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("ReturnedKakomantis UnderworldBolt", () => {
  it("blocks healing from either attack until the start of the caster's next turn", () => {
    const e = feature(UnderworldBolt, "Underworld Bolt", "Hit: 7 (2d4 + 2) necrotic damage. Struck, the target can't regain hit points until the start of the test shade's next turn.");
    expect(e.effects).toMatchObject([{
      name: "Underworld Bolt: No Healing",
      activityTypesMatch: ["attack"],
      changes: [ChangeHelper.damageImmunityChange("healing", 30)],
      options: { expiry: "sourceStart" },
    }]);
    expect(feature(UnderworldBolt, "Underworld Bolt", "Hit: 7 (2d4 + 2) necrotic damage.").effects).toEqual([]);
  });
});

describe("ArchonOfFallingStars ReturnToNyx", () => {
  it("bursts around a corpse at the corpse's range", () => {
    expect(feature(ReturnToNyx, "Return to Nyx", "The test archon makes a corpse it can see within 60 feet of it explode. Each creature within 5 feet of the corpse rolls a DC 12 Dexterity saving throw.").activity)
      .toEqual({ rangeValue: 60, rangeType: "ft", overrideRange: true, overrideTemplate: true, data: { target: { template: { type: "sphere", size: "5", units: "ft" }, affects: { type: "creature" } } } });
    expect(feature(ReturnToNyx, "Return to Nyx", "Each creature within 5 feet of the test archon takes 11 (2d10) radiant damage.").activity).toBeNull();
  });
});

describe("Tromokratis TentacleGrasp", () => {
  const text = "Hit: 10 (2d6 + 3) bludgeoning damage, and the target is grappled (escape DC 15). Still held when its next turn ends, it is flung away: the test kraken throws the target 30 feet. It lands prone and takes 7 (2d6) bludgeoning damage.";

  it("keeps the hit to the weapon's damage and throws the target prone for the landing's", () => {
    const e = feature(TentacleGrasp, "Tentacle Grasp", text);
    expect(e.activity).toEqual({ primaryOnly: true, removeDamageParts: true });
    const [toss] = e.additionalActivities;
    expect(toss.init).toMatchObject({ name: "Throw", id: "ddbTentacleThrow", type: "damage" });
    expect(toss.build?.damageParts).toMatchObject([{ number: 2, denomination: 6, types: ["bludgeoning"] }]);
    expect(toss.overrides).toMatchObject({ noeffect: false, namedEffectsOnly: true });
    expect(e.effects).toMatchObject([{ statuses: ["Prone"], activityMatch: "Throw" }]);
  });

  it("changes nothing without the throw", () => {
    const e = feature(TentacleGrasp, "Tentacle Grasp", "Hit: 10 (2d6 + 3) bludgeoning damage, and the target is grappled (escape DC 15).");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

describe("Tromokratis CoralGrowth", () => {
  it("gives the monster its AC bonus from a self use beside the save", () => {
    const e = feature(CoralGrowth, "Coral Growth", "Coral bursts out around the test kraken. Until the start of its next turn, the test kraken gains a +1 bonus to AC.");
    const [bonus] = e.additionalActivities;
    expect(bonus.init).toMatchObject({ name: "AC Bonus", id: "ddbCoralGrowthAC", type: "utility" });
    expect(bonus.overrides).toMatchObject({ noeffect: false });
    expect(e.effects).toMatchObject([{ activityMatch: "AC Bonus", changes: [{ key: "system.attributes.ac.bonus", value: "1" }], options: { expiry: "sourceStart" } }]);
    expect(feature(CoralGrowth, "Coral Growth", "Each creature within 5 feet takes 9 (2d8) slashing damage.").additionalActivities).toEqual([]);
  });
});

describe("BrokenKingAntigonos Amphora", () => {
  it("restrains the target the hit puts inside", () => {
    expect(feature(Amphora, "Amphora", "Hit: 5 (1d6 + 2) bludgeoning damage. If the jar is empty, the target is restrained inside.").effects)
      .toMatchObject([{ name: "Amphora: Restrained", statuses: ["Restrained"], activityTypesMatch: ["attack"] }]);
    expect(feature(Amphora, "Amphora", "Hit: 5 (1d6 + 2) bludgeoning damage.").effects).toEqual([]);
  });
});

describe("Arasta ArmorOfSpiders", () => {
  it("adds the temporary hit points as a second roll on the same use", () => {
    const [temp] = feature(ArmorOfSpiders, "Armor of Spiders (Mythic Trait)", "Instead, she regains 50 hit points. In addition, her brood covers her, granting her 25 temporary hit points.").additionalActivities;
    expect(temp.init).toMatchObject({ name: "Temporary Hit Points", id: "ddbSpiderArmorTH", type: "heal" });
    expect(temp.build).toMatchObject({ generateHealing: true, healingPart: { bonus: "25", types: ["temphp"] } });
    expect(feature(ArmorOfSpiders, "Armor of Spiders (Mythic Trait)", "Instead, she regains 50 hit points.").additionalActivities).toEqual([]);
  });
});

describe("Hythonia NumbingClaws", () => {
  it("paralyzes until the start of her next turn, not for the option's hour", () => {
    const e = feature(NumbingClaws, "Numbing Claws", "She can use these options for 1 hour after shedding. Numbing Claws. The test medusa attacks twice. If both hit the same creature, it must succeed on a DC 12 Constitution saving throw or become paralyzed until the start of her next turn.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toEqual([{ name: "Numbing Claws: Paralyzed", statuses: ["Paralyzed"], activityTypesMatch: ["save"], options: { transfer: false, expiry: "sourceStart" } }]);
    const plain = feature(NumbingClaws, "Numbing Claws", "It must succeed on a DC 12 Constitution saving throw or become paralyzed for 1 minute.");
    expect(plain.clearAutoEffects).toBe(false);
    expect(plain.effects).toEqual([]);
  });
});

describe("ArchonOfFallingStars RadiantRebirth", () => {
  it("blinds until the start of the archon's turn", () => {
    const e = feature(RadiantRebirth, "Radiant Rebirth", "Nearby creatures roll a DC 12 Constitution saving throw or take 9 (2d8) radiant damage and are blinded until the start of the test archon's turn.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toEqual([{ name: "Radiant Rebirth: Blinded", statuses: ["Blinded"], activityTypesMatch: ["save"], options: { transfer: false, expiry: "sourceStart" } }]);
    expect(feature(RadiantRebirth, "Radiant Rebirth", "Nearby creatures are blinded for 1 minute.").clearAutoEffects).toBe(false);
  });
});

describe("SatyrReveler EnthrallingPerformance", () => {
  it("charms for the hour the text gives", () => {
    const e = feature(EnthrallingPerformance, "Enthralling Performance", "Listeners roll a DC 11 Wisdom saving throw or are charmed. The charm ends after 1 hour, or when it is harmed.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ statuses: ["Charmed"], activityTypesMatch: ["save"], options: { durationSeconds: 3600 } }]);
    expect(feature(EnthrallingPerformance, "Enthralling Performance", "Listeners are charmed.").effects).toEqual([]);
  });
});

describe("BrokenKingAntigonos DecrepitState", () => {
  it("gives every attack roll Disadvantage passively", () => {
    expect(feature(DecrepitState, "Decrepit State", "The test king has disadvantage on his attack rolls.").effects)
      .toEqual([{ name: "Decrepit State", changes: [ChangeHelper.disadvantageAttackChange()], options: { transfer: true } }]);
    expect(feature(DecrepitState, "Decrepit State", "The test king is old.").effects).toEqual([]);
  });
});

describe("Avarice BanishingRebuke", () => {
  const text = "When the test witch is hurt by a creature she can see within 30 feet of her, she can banish that creature to a cold pocket of space for 1 minute. Inside, it is incapacitated, and the chill deals 3 (1d6) cold damage at the start of each of its turns. It tries a DC 12 Charisma saving throw at the end of each of its turns and comes back when it succeeds.";

  it("banishes with no save, with the cold and the escape save as turn rolls", () => {
    const e = feature(BanishingRebuke, "Banishing Rebuke", text);
    expect(e.type).toBe("utility");
    expect(e.activity).toEqual({ primaryOnly: true, removeDamageParts: true, targetType: "creature", targetCount: "1", noTemplate: true });
    const [cold, escape] = e.additionalActivities;
    expect(cold.init).toMatchObject({ name: "Prison Cold", id: "ddbBanishRebukeC", type: "damage" });
    expect(cold.build).toMatchObject({ damageParts: [{ number: 1, denomination: 6, types: ["cold"] }], activationOverride: { type: "turnStart" } });
    expect(escape.init).toMatchObject({ name: "Escape", id: "ddbBanishRebukeE", type: "save" });
    expect(escape.build).toMatchObject({ saveOverride: { ability: ["cha"], dc: { formula: "12" } }, generateDamage: false, activationOverride: { type: "turnEnd" } });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ name: "Banished", statuses: ["Incapacitated"], activityTypesMatch: ["utility"], options: { durationSeconds: 60 } }]);
  });

  it("changes nothing without the escape save", () => {
    const e = feature(BanishingRebuke, "Banishing Rebuke", "She can banish that creature for 1 minute. It takes 3 (1d6) cold damage at the start of each of its turns.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

describe("AurilSecondForm IceStasis", () => {
  const text = "A shard of frost forms beside the test goddess, and she targets a creature she can see within 30 feet of the shard. The target must succeed on a DC 15 Charisma saving throw or become trapped in the crystal. Anything trapped in the crystal is stunned, and it suffers 7 (2d6) cold damage at the start of each of its turns. It can repeat the saving throw at the end of each of its turns and breaks out when it succeeds.";

  it("traps on the first save and rolls the cold and the repeat on their own", () => {
    const e = feature(IceStasis, "Ice Stasis", text);
    expect(e.activity).toEqual({
      primaryOnly: true, removeDamageParts: true, targetType: "creature", targetCount: "1", noTemplate: true,
      rangeValue: 30, rangeType: "ft", overrideRange: true,
    });
    const [cold, repeat] = e.additionalActivities;
    expect(cold.init).toMatchObject({ name: "Stasis Cold", id: "ddbIceStasisCold", type: "damage" });
    expect(cold.build).toMatchObject({ damageParts: [{ number: 2, denomination: 6, types: ["cold"] }], activationOverride: { type: "turnStart" } });
    expect(repeat.init).toMatchObject({ name: "Repeat Save", id: "ddbIceStasisSave", type: "save" });
    expect(repeat.build).toMatchObject({ saveOverride: { ability: ["cha"], dc: { formula: "15" } }, activationOverride: { type: "turnEnd" } });
    expect(e.effects).toMatchObject([{ name: "Ice Stasis: Trapped", statuses: ["Stunned"], activityTypesMatch: ["save"], activityIdsExclude: ["ddbIceStasisSave"] }]);
  });

  it("changes nothing without the trap", () => {
    const e = feature(IceStasis, "Ice Stasis", "The target must succeed on a DC 15 Charisma saving throw or take 7 (2d6) cold damage.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

describe("ColdlightWalker BlindingLight", () => {
  const build = (text: string) => makeEnricherData(BlindingLight, { name: "Blinding Light", actions: null, ddbParser: { strippedHtml: text } });

  it("lights the walker and aims the save at one creature within the bright light", () => {
    const e = build("The test lamp sheds bright light in a 15-foot radius and dim light for an additional 15 feet. As a bonus action, the lamp can target one creature in its bright light and force a DC 11 Constitution saving throw or blind it.");
    expect(e.activity).toEqual({ targetType: "creature", targetCount: "1", noTemplate: true, rangeValue: 15, rangeType: "ft", overrideRange: true });
    expect(Object.fromEntries((e.effects[0]?.changes ?? []).map((change) => [change.key, change.value])))
      .toMatchObject({ "token.light.bright": "15", "token.light.dim": "30" });
  });

  it("keeps the light's own self activity without the single target", () => {
    expect(build("The test lamp sheds bright light in a 15-foot radius and dim light for an additional 15 feet.").activity)
      .toEqual({ targetType: "self", noTemplate: true });
  });
});

describe("ChimericWeasel ChimericCreation", () => {
  it("lights eyes that emit their light", () => {
    const e = makeEnricherData(ChimericWeaselCreation, { name: "Chimeric Creation", actions: null, ddbParser: { strippedHtml: "The test stoat's eyes emit bright light out in a 10-foot radius and dim light for an additional 10 feet." } });
    expect(Object.fromEntries((e.effects[0]?.changes ?? []).map((change) => [change.key, change.value])))
      .toMatchObject({ "token.light.bright": "10", "token.light.dim": "20" });
  });
});

describe("ChardalynDragon MalevolentPresence", () => {
  it("saves every creature in an emanation around the dragon", () => {
    expect(feature(MalevolentPresence, "Malevolent Presence", "Each creature within 20 feet of the dragon must succeed on a DC 13 Wisdom saving throw or be charmed by it for 1 minute.").activity)
      .toEqual({
        targetType: "creature",
        rangeSelf: true,
        overrideTemplate: true,
        data: { target: { template: { type: "radius", size: "20", units: "ft" }, affects: { type: "creature" } } },
      });
    expect(feature(MalevolentPresence, "Malevolent Presence", "One creature must succeed on a DC 13 Wisdom saving throw.").activity).toBeNull();
  });
});

describe("GunvaldHalraggson MenacingBlows", () => {
  it("keeps the save to the fright, the weapons rolling the extra damage", () => {
    const e = feature(MenacingBlows, "Menacing Blows", "The test chief deals an extra 4 (1d8) damage when he hits a target with a weapon attack. A creature target must succeed on a DC 12 Wisdom saving throw or be frightened until the start of his next turn.");
    expect(e.activity).toEqual({ primaryOnly: true, removeDamageParts: true });
    expect(e.additionalActivities ?? []).toEqual([]);
    expect(feature(MenacingBlows, "Menacing Blows", "A creature target must succeed on a DC 12 Wisdom saving throw or be frightened.").activity).toBeNull();
  });
});

describe("HeadlessIronGolem Headless", () => {
  it("blinds and deafens the golem passively", () => {
    expect(feature(Headless, "Headless", "The test golem is blinded and deafened.").effects)
      .toMatchObject([{ name: "Headless", statuses: ["Blinded", "Deafened"], changes: [ChangeHelper.disadvantageAttackChange()], options: { transfer: true } }]);
    expect(feature(Headless, "Headless", "The test golem has no head.").effects).toEqual([]);
  });
});

describe("AurilThirdForm IntensifyAura", () => {
  it("strengthens the aura from a self utility that deals nothing itself", () => {
    const e = feature(IntensifyAura, "Intensify Aura", "The test goddess's Chill Aura deals an extra 4 cold damage until the end of her next turn.");
    expect(e.type).toBe("utility");
    expect(e.activity).toEqual({ primaryOnly: true, removeDamageParts: true, targetType: "self", rangeSelf: true, noTemplate: true });
    const plain = feature(IntensifyAura, "Intensify Aura", "Each creature nearby takes 4 cold damage.");
    expect(plain.type).toBeNull();
    expect(plain.activity).toBeNull();
  });
});

describe("AurilThirdForm BlizzardVeil", () => {
  it("places an emanation that follows her, held by concentration", () => {
    const e = feature(BlizzardVeil, "Blizzard Veil", "Snow whirls in a 20-foot-radius sphere centered on herself, and the sphere moves with the test goddess. It ends when her concentration is broken.");
    expect(e.activity).toMatchObject({
      rangeSelf: true,
      overrideTemplate: true,
      data: { target: { template: { type: "radius", size: "20", units: "ft" } }, duration: { units: "spec", concentration: true } },
    });
    expect(feature(BlizzardVeil, "Blizzard Veil", "Snow fills a 20-foot-radius sphere centered on a point she can see.").activity).toBeNull();
  });
});

describe("MightyServantOfLeuko MagicResistantConstruction", () => {
  const build = (text: string) => makeEnricherData(MagicResistantConstruction, { name: "Magic Resistant Construction", actions: null, ddbParser: { strippedHtml: text } });

  it("adds Disadvantage to spell attacks against it beside the save advantage", () => {
    const effects = build("The test titan resists magic, and spell attacks against it have disadvantage.").effects;
    expect(effects.flatMap(keys)).toEqual(expect.arrayContaining([
      "flags.automated-conditions-5e.save.advantage",
      "flags.automated-conditions-5e.grants.attack.disadvantage",
      "flags.midi-qol.magicResistance.all",
      "flags.midi-qol.grants.disadvantage.attack.msak",
      "flags.midi-qol.grants.disadvantage.attack.rsak",
    ]));
    const ac5e = effects.find((effect) => effect.ac5eChanges?.length);
    expect(ac5e?.ac5eChanges?.find((change) => change.key.endsWith("grants.attack.disadvantage"))?.value).toBe("actionType.msak || actionType.rsak");
  });

  it("keeps plain Magic Resistance without the spell attack clause", () => {
    expect(build("The test titan resists magic.").effects.flatMap(keys))
      .not.toContain("flags.automated-conditions-5e.grants.attack.disadvantage");
  });
});

describe("CloudGiantGhost WindHowl", () => {
  it("saves up to the chosen creatures in range instead of a radius", () => {
    expect(feature(WindHowl, "Wind Howl", "A gale engulfs up to two creatures of the test spirit's choice that it can see within 40 feet of it. Each target must make a DC 12 Constitution saving throw, taking 5 (2d4) cold damage on a failed save.").activity)
      .toEqual({ targetType: "creature", targetCount: "2", noTemplate: true, rangeValue: 40, rangeType: "ft", overrideRange: true });
    expect(feature(WindHowl, "Wind Howl", "Each creature within 40 feet of the spirit must make a DC 12 Constitution saving throw.").activity).toBeNull();
  });
});

describe("SapphireSentinel Sapphire", () => {
  it("gives the gem its charges, regained at dawn, and spends one per use", () => {
    const e = feature(Sapphire, "Sapphire", "The gem has 4 charges. As an action, the test statue can expend 1 charge to cast light from the gem. It regains 1d4 expended charges daily at dawn.");
    expect(e.activity).toEqual({ addItemConsume: true });
    expect(e.override).toEqual({ uses: { spent: 0, max: "4", recovery: [{ period: "dawn", type: "formula", formula: "1d4" }] } });
    expect(feature(Sapphire, "Sapphire", "The gem glows faintly.").override).toBeNull();
  });
});

describe("NintraSiotta ShadowStrikes", () => {
  const TEXT = "If unseen, the test witch's reflection can attack a creature within 15 feet of her: the reflection makes two bite attacks, each attack identical to the test witch's bite attack except that it deals cold damage instead of piercing damage.";
  const parser = (actions: string) => ({ ddbMonster: { source: { actionsDescription: actions } } });

  it("adds the shadow's attack, copied from the monster's own with the new damage type", () => {
    const e = feature(ShadowStrikes, "Shadow Strikes", TEXT, parser("<p><strong>Bite.</strong> <em>Melee Weapon Attack:</em> +6 to hit, reach 5 ft., one target. <em>Hit:</em> 7 (1d6 + 4) piercing damage.</p>"));
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Shadow Bite", id: "ddbShadowStrikeC", type: "attack" });
    expect(extra.build?.attackOverride).toMatchObject({ bonus: "6", flat: true, type: { value: "melee", classification: "weapon" } });
    expect(extra.build?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 6, bonus: "4", types: ["cold"] });
    expect(extra.build?.rangeOverride).toMatchObject({ value: 15, units: "ft" });
    expect(extra.build?.activationOverride?.condition).toContain("two bite attacks");
  });

  it("adds nothing when the copied attack is missing", () => {
    expect(feature(ShadowStrikes, "Shadow Strikes", TEXT, parser("<p><strong>Claw.</strong> <em>Melee Weapon Attack:</em> +6 to hit, reach 5 ft., one target. <em>Hit:</em> 7 (1d6 + 4) slashing damage.</p>")).additionalActivities).toEqual([]);
  });
});

describe("LichenLich FireStorm", () => {
  it("places the text's number of contiguous cubes", () => {
    expect(feature(FireStorm, "Fire Storm", "The test lich fills up to six 5-foot cubes with flame, each adjacent to the face of another cube.").activity)
      .toEqual({
        overrideTemplate: true,
        data: { target: { template: { count: "6", contiguous: true, type: "cube", size: "5", units: "ft" }, affects: { type: "creature" } } },
      });
    expect(feature(FireStorm, "Fire Storm", "The test lich fills a 5-foot cube with flame.").activity).toBeNull();
  });
});

describe("Skitterwidget GoodParent", () => {
  it("aims the reaction at the one creature it protects", () => {
    expect(feature(GoodParent, "Good Parent", "The test hen imposes disadvantage on one attack roll made against a chick it can see within 10 feet of it.").activity)
      .toEqual({ targetType: "creature", targetCount: "1", noTemplate: true, rangeValue: 10, rangeType: "ft", overrideRange: true });
    expect(feature(GoodParent, "Good Parent", "The test hen clucks loudly.").activity).toBeNull();
  });
});

describe("ArrantQuill SupremeMockery", () => {
  const build = (text: string) => makeEnricherData(SupremeMockery, { name: "Supreme Mockery", actions: null, ddbParser: { strippedHtml: text } });

  it("gives the Vicious Mockery Disadvantage under the action's own name", () => {
    const e = build("A heckled foe takes 5 (2d4) psychic damage and has disadvantage on the next attack roll it tries.");
    expect(e.effects).toMatchObject([{ name: "Supreme Mockery", options: { expiry: "targetEnd" } }]);
    expect(e.activity).toEqual({ targetType: "creature", targetCount: "1" });
    expect(build("A heckled foe takes 5 (2d4) psychic damage.").effects).toEqual([]);
  });
});
