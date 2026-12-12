import { setMockSettings } from "../../_setup/foundryMocks";
import ChangeHelper from "../../../src/parser/enrichers/effects/ChangeHelper";
import Maneuver from "../../../src/parser/enrichers/monster/Generic/Maneuver";
import DeflectMissile from "../../../src/parser/enrichers/monster/Generic/DeflectMissile";
import Counterattack from "../../../src/parser/enrichers/monster/Generic/Counterattack";
import Parry from "../../../src/parser/enrichers/monster/Generic/Parry";
import WarCry from "../../../src/parser/enrichers/monster/Generic/WarCry";
import GrappleConditions from "../../../src/parser/enrichers/monster/Generic/GrappleConditions";
import ConsumeLife from "../../../src/parser/enrichers/monster/Generic/ConsumeLife";
import DamageAura from "../../../src/parser/enrichers/monster/Generic/DamageAura";
import ObserverCheck from "../../../src/parser/enrichers/monster/Generic/ObserverCheck";
import OngoingDamage from "../../../src/parser/enrichers/monster/Generic/OngoingDamage";
import StagedSave from "../../../src/parser/enrichers/monster/Generic/StagedSave";
import InfernalWound from "../../../src/parser/enrichers/monster/Generic/InfernalWound";
import FeyMelody from "../../../src/parser/enrichers/monster/Generic/FeyMelody";
import StatusRider from "../../../src/parser/enrichers/monster/Generic/StatusRider";
import CastFailedSave from "../../../src/parser/enrichers/monster/Generic/CastFailedSave";
import StirgeBloodDrain from "../../../src/parser/enrichers/monster/Stirge/BloodDrain";
import NextAttackDisadvantage from "../../../src/parser/enrichers/monster/Generic/NextAttackDisadvantage";
import LordlyPresence from "../../../src/parser/enrichers/monster/Generic/LordlyPresence";
import HalfDragonBreath from "../../../src/parser/enrichers/monster/HalfDragon/DragonsBreath";
import HalfDragonClaw from "../../../src/parser/enrichers/monster/HalfDragon/Claw";
import DeadlyAim from "../../../src/parser/enrichers/monster/BanditCrimeLord/DeadlyAim";
import ToxicEscape from "../../../src/parser/enrichers/monster/Yochlol/ToxicEscape";
import VowOfRevenge from "../../../src/parser/enrichers/monster/Revenant/VowOfRevenge";
import BeguilingHex from "../../../src/parser/enrichers/monster/UnspeakableHorror/BeguilingHex";
import BileHex from "../../../src/parser/enrichers/monster/UnspeakableHorror/BileHex";
import RealityStealingHex from "../../../src/parser/enrichers/monster/UnspeakableHorror/RealityStealingHex";
import LarvalBurst from "../../../src/parser/enrichers/monster/CarrionStalker/LarvalBurst";
import DeadlyShaping from "../../../src/parser/enrichers/monster/RelentlessJuggernaut/DeadlyShaping";
import SufferingEchoes from "../../../src/parser/enrichers/monster/GallowsSpeaker/SufferingEchoes";
import ForetellingTouch from "../../../src/parser/enrichers/monster/GallowsSpeaker/ForetellingTouch";
import SpellRedirection from "../../../src/parser/enrichers/monster/SwarmOfGremishkas/SpellRedirection";
import PixieDust from "../../../src/parser/enrichers/monster/WitchlightHand/PixieDust";
import AlterSize from "../../../src/parser/enrichers/monster/SkabathaNightshade/AlterSize";
import FeyBeguilement from "../../../src/parser/enrichers/monster/IggwilvTheWitchQueen/FeyBeguilement";
import Feint from "../../../src/parser/enrichers/monster/Elkhorn/Feint";
import SaltOsmosis from "../../../src/parser/enrichers/monster/GiantSnail/SaltOsmosis";
import StaffSpell from "../../../src/parser/enrichers/monster/Ringlerun/StaffSpell";
import Steel from "../../../src/parser/enrichers/monster/Strongheart/Steel";
import EldritchEscape from "../../../src/parser/enrichers/monster/Skylla/EldritchEscape";
import BrandingIron from "../../../src/parser/enrichers/monster/AgdonLongscarf/BrandingIron";
import EndsInsideDamage from "../../../src/parser/enrichers/monster/Generic/EndsInsideDamage";
import UpToTargets from "../../../src/parser/enrichers/monster/Generic/UpToTargets";
import ExponentialLash from "../../../src/parser/enrichers/monster/QuandrixPledgemage/ExponentialLash";
import WitherBurst from "../../../src/parser/enrichers/monster/WitherbloomPledgemage/WitherBurst";
import VerdantTalisman from "../../../src/parser/enrichers/monster/WitherbloomPledgemage/VerdantTalisman";
import CounselOfThePast from "../../../src/parser/enrichers/monster/SpiritStatueMascot/CounselOfThePast";
import MageTracker from "../../../src/parser/enrichers/monster/MageHunter/MageTracker";
import WeightOfHistory from "../../../src/parser/enrichers/monster/LoreholdProfessorOfChaos/WeightOfHistory";
import SwampClaw from "../../../src/parser/enrichers/monster/Groff/SwampClaw";
import Dilation from "../../../src/parser/enrichers/monster/QuandrixProfessorOfSubstance/Dilation";
import Augment from "../../../src/parser/enrichers/monster/FractalMascot/Augment";
import Diminish from "../../../src/parser/enrichers/monster/FractalMascot/Diminish";
import DiminutionBreath from "../../../src/parser/enrichers/monster/TanazirQuandrix/DiminutionBreath";
import Demotivate from "../../../src/parser/enrichers/monster/SilverquillPledgemage/Demotivate";
import VociferousForm from "../../../src/parser/enrichers/monster/WitherbloomPledgemage/VociferousForm";
import DesiccatingBreath from "../../../src/parser/enrichers/monster/Generic/DesiccatingBreath";
import DisorientingBreath from "../../../src/parser/enrichers/monster/Generic/DisorientingBreath";
import ArcaneSpear from "../../../src/parser/enrichers/monster/Generic/ArcaneSpear";
import CalmingMist from "../../../src/parser/enrichers/monster/MetallicWarbler/CalmingMist";
import TorporSpores from "../../../src/parser/enrichers/monster/EggHunterAdult/TorporSpores";
import Pinion from "../../../src/parser/enrichers/monster/DragonboneGolem/Pinion";
import LightningBurst from "../../../src/parser/enrichers/monster/AnimatedBreath/LightningBurst";
import ArmorOfStorms from "../../../src/parser/enrichers/monster/AncientDragonTurtle/ArmorOfStorms";
import ChromaticFlames from "../../../src/parser/enrichers/monster/AspectOfTiamat/ChromaticFlames";
import InhabitObject from "../../../src/parser/enrichers/monster/DraconicShard/InhabitObject";
import PutridAura from "../../../src/parser/enrichers/monster/AnimatedBreath/PutridAura";
import SpectralDagger from "../../../src/parser/enrichers/monster/Generic/SpectralDagger";
import CultBenefits from "../../../src/parser/enrichers/monster/Generic/CultBenefits";
import Protection from "../../../src/parser/enrichers/monster/Generic/Protection";
import MoonWeaversVeil from "../../../src/parser/enrichers/monster/AlyxianTheAbsolved/MoonWeaversVeil";
import AlyxianFlare from "../../../src/parser/enrichers/monster/AlyxianTheCallous/Flare";
import VirulentSorrow from "../../../src/parser/enrichers/monster/SwarmOfSorrowfish/VirulentSorrow";
import BrassCrossbow from "../../../src/parser/enrichers/monster/Orthon/BrassCrossbow";
import SculptedExplosion from "../../../src/parser/enrichers/monster/EvokerWizard/SculptedExplosion";
import RetractFilament from "../../../src/parser/enrichers/monster/CaveFisher/RetractFilament";
import CloakOfTheMountain from "../../../src/parser/enrichers/monster/Wynling/CloakOfTheMountain";
import OtherworldlyMelody from "../../../src/parser/enrichers/monster/Whistler/OtherworldlyMelody";
import PlagueWinds from "../../../src/parser/enrichers/monster/Tlacatecolo/PlagueWinds";
import Wrap from "../../../src/parser/enrichers/monster/Gadabout/Wrap";
import SnareShip from "../../../src/parser/enrichers/monster/AsteroidSpider/SnareShip";
import DestinyCurse from "../../../src/parser/enrichers/monster/FateHag/DestinyCurse";
import BrimstoneVapor from "../../../src/parser/enrichers/monster/Hulgaz/BrimstoneVapor";
import SquirmingDodge from "../../../src/parser/enrichers/monster/FragmentOfKrokulmar/SquirmingDodge";
import EmpoweringAegis from "../../../src/parser/enrichers/monster/Asteria/EmpoweringAegis";
import StepIntoNothing from "../../../src/parser/enrichers/monster/GrimChampionOfDesolation/StepIntoNothing";
import FinalBlade from "../../../src/parser/enrichers/monster/HierophantMedusa/FinalBlade";
import Daggersword from "../../../src/parser/enrichers/monster/XenkYendar/Daggersword";
import DaggerswordFlourish from "../../../src/parser/enrichers/monster/XenkYendar/DaggerswordFlourish";
import ShadowDash from "../../../src/parser/enrichers/monster/HarrowHawk/ShadowDash";
import ChosenDamageType from "../../../src/parser/enrichers/monster/Generic/ChosenDamageType";
import DamageReduction from "../../../src/parser/enrichers/monster/Generic/DamageReduction";
import AbyssalVisage from "../../../src/parser/enrichers/monster/TashaTheWitch/AbyssalVisage";
import ArcaneRebuff from "../../../src/parser/enrichers/monster/TashaTheWitch/ArcaneRebuff";
import PhantomDeathwolf from "../../../src/parser/enrichers/monster/Deathwolf/PhantomDeathwolf";
import SerratedBolt from "../../../src/parser/enrichers/monster/Glaive/SerratedBolt";
import Overdrive from "../../../src/parser/enrichers/monster/Glaive/Overdrive";
import EagerBetrayer from "../../../src/parser/enrichers/monster/KasTheBetrayer/EagerBetrayer";
import ParryingRiposte from "../../../src/parser/enrichers/monster/KasTheBetrayer/ParryingRiposte";
import SilverFire from "../../../src/parser/enrichers/monster/AlustrielSilverhand/SilverFire";
import GrenadeLauncher from "../../../src/parser/enrichers/monster/CombatRobot/GrenadeLauncher";
import TreeShape from "../../../src/parser/enrichers/monster/Derwyth/TreeShape";
import NextAttackAdvantage from "../../../src/parser/enrichers/monster/Generic/NextAttackAdvantage";
import AuraOfResilience from "../../../src/parser/enrichers/monster/ChampionOfGorm/AuraOfResilience";
import AuraOfDeception from "../../../src/parser/enrichers/monster/ChampionOfUsamigaras/AuraOfDeception";
import ConcentrationDisadvantageAura from "../../../src/parser/enrichers/monster/Generic/ConcentrationDisadvantageAura";
import DrainMemories from "../../../src/parser/enrichers/monster/MemoryWeb/DrainMemories";
import BreathOfTranquility from "../../../src/parser/enrichers/monster/TheGardener/BreathOfTranquility";
import MarkedTarget from "../../../src/parser/enrichers/monster/Generic/MarkedTarget";
import LunarWisp from "../../../src/parser/enrichers/monster/VadalisHeir/LunarWisp";
import VanishingTrick from "../../../src/parser/enrichers/monster/Flizzlebin/VanishingTrick";
import NameSleep from "../../../src/parser/enrichers/monster/LorwynGiant/NameSleep";
import BefuddlingRay from "../../../src/parser/enrichers/monster/NoggleWildMage/BefuddlingRay";
import SabotagingSwipe from "../../../src/parser/enrichers/monster/NoggleRansacker/SabotagingSwipe";
import RolledDamageType from "../../../src/parser/enrichers/monster/Generic/RolledDamageType";
import NedragaardKeep from "../../../src/parser/enrichers/monster/LordSothOfSithicusDMR/NedragaardKeep";
import BolsterAllies from "../../../src/parser/enrichers/monster/EzDAvenir/BolsterAllies";
import ShadowVeil from "../../../src/parser/enrichers/monster/SaidraDHonaire/ShadowVeil";
import DeadlyContraption from "../../../src/parser/enrichers/monster/IvanDilisnya/DeadlyContraption";
import WildMagicSurge from "../../../src/parser/enrichers/monster/Hazlik/WildMagicSurge";
import DisruptingBurst from "../../../src/parser/enrichers/monster/BrainInAJar/DisruptingBurst";
import ToxinWave from "../../../src/parser/enrichers/monster/IvanaBoritsi/ToxinWave";
import ImpalingSpear from "../../../src/parser/enrichers/monster/VladeskaDrakov/ImpalingSpear";
import AversionToWind from "../../../src/parser/enrichers/monster/SmokeElemental/AversionToWind";
import WardingBond from "../../../src/parser/enrichers/monster/AngelOfObsession/WardingBond";
import IcePiercingForm from "../../../src/parser/enrichers/monster/IceElemental/PiercingForm";
import CullingAura from "../../../src/parser/enrichers/monster/DeadThreeScion/CullingAura";
import DeathlyGrasp from "../../../src/parser/enrichers/monster/ValindraShadowmantle/DeathlyGrasp";
import WerewyvernStinger from "../../../src/parser/enrichers/monster/Werewyvern/Stinger";
import SilenceTheLiving from "../../../src/parser/enrichers/monster/ScreamThief/SilenceTheLiving";
import WebWhip from "../../../src/parser/enrichers/monster/Skinweaver/WebWhip";
import BlazingRadiance from "../../../src/parser/enrichers/monster/AngelOfEmpyreus/BlazingRadiance";
import CorpsejawBite from "../../../src/parser/enrichers/monster/Corpsejaw/Bite";
import Instinctive from "../../../src/parser/enrichers/monster/GnollBrute/Instinctive";
import BoneArmor from "../../../src/parser/enrichers/monster/BoneTrader/BoneArmor";
import BloodyInspiration from "../../../src/parser/enrichers/monster/Bloodbonded/BloodyInspiration";
import UnrelentingCharge from "../../../src/parser/enrichers/monster/EmpyreanBrazenBull/UnrelentingCharge";
import AccursedDeath from "../../../src/parser/enrichers/monster/YoungBlightscaleDragon/AccursedDeath";
import TemptingCall from "../../../src/parser/enrichers/monster/LesserAvariceSeraph/TemptingCall";
import AnnihilationField from "../../../src/parser/enrichers/monster/Caprathorn/AnnihilationField";
import ContaminatedAmmunition from "../../../src/parser/enrichers/monster/RatPrince/ContaminatedAmmunition";
import HypnoticPollen from "../../../src/parser/enrichers/monster/HypnoticEldritchBlossom/HypnoticPollen";
import DazzlingIllumination from "../../../src/parser/enrichers/monster/Gravekeeper/DazzlingIllumination";
import Misdirection from "../../../src/parser/enrichers/monster/QueenOfThieves/Misdirection";
import SpectralVision from "../../../src/parser/enrichers/monster/CyclopeanDreg/SpectralVision";
import SummonShadows from "../../../src/parser/enrichers/monster/Executioner/SummonShadows";
import PsychicWail from "../../../src/parser/enrichers/monster/WarpWitch/PsychicWail";
import ArdeasVigor from "../../../src/parser/enrichers/monster/LumaClericOfArdea/ArdeasVigor";
import CallAvalanche from "../../../src/parser/enrichers/monster/MountainLion/CallAvalanche";
import MagmaThrow from "../../../src/parser/enrichers/monster/AspectOfFire/MagmaThrow";
import FuelForTheFire from "../../../src/parser/enrichers/monster/AspectOfFire/FuelForTheFire";
import Caustic from "../../../src/parser/enrichers/monster/CausticSlime/Caustic";
import AshCover from "../../../src/parser/enrichers/monster/Ashsnake/AshCover";
import ReyasKeenEye from "../../../src/parser/enrichers/monster/StrigTracker/ReyasKeenEye";
import AgonizingGaze from "../../../src/parser/enrichers/monster/Angatra/AgonizingGaze";
import AirHatred from "../../../src/parser/enrichers/monster/AlAeshmaGenie/AirHatred";
import ArcticHunter from "../../../src/parser/enrichers/monster/Beli/ArcticHunter";
import AuraOfValor from "../../../src/parser/enrichers/monster/Valkyrie/AuraOfValor";
import AlchemicalBolt from "../../../src/parser/enrichers/monster/KoboldAlchemist/AlchemicalBolt";
import AlchemicalDagger from "../../../src/parser/enrichers/monster/KoboldAlchemist/AlchemicalDagger";
import AnimatingWorms from "../../../src/parser/enrichers/monster/WormheartedSuffragan/AnimatingWorms";
import ArcaneDoubling from "../../../src/parser/enrichers/monster/Doppelrat/ArcaneDoubling";
import AlienPiping from "../../../src/parser/enrichers/monster/Selang/AlienPiping";
import AntlerGlaive from "../../../src/parser/enrichers/monster/FarDarrig/AntlerGlaive";
import BurstOfBreath from "../../../src/parser/enrichers/monster/Ashwalker/BurstOfBreath";
import BattleFrenzy from "../../../src/parser/enrichers/monster/Einherjar/BattleFrenzy";
import BredToTheSaddle from "../../../src/parser/enrichers/monster/Gerridae/BredToTheSaddle";
import BlisteringRadiance from "../../../src/parser/enrichers/monster/MalakbelDemon/BlisteringRadiance";
import BoilerWeakness from "../../../src/parser/enrichers/monster/SteamGolem/BoilerWeakness";
import BreathStealingPresence from "../../../src/parser/enrichers/monster/UshabtiRoyalGuard/BreathStealingPresence";
import HauntersSpear from "../../../src/parser/enrichers/monster/RelentlessNightmare/HauntersSpear";
import MothersVisage from "../../../src/parser/enrichers/monster/MotherLorinda/MothersVisage";
import MindSwap from "../../../src/parser/enrichers/monster/Yithian/MindSwap";
import ConditionSaveDisadvantage from "../../../src/parser/enrichers/monster/Generic/ConditionSaveDisadvantage";
import ElementalBreath from "../../../src/parser/enrichers/monster/FleshColossus/ElementalBreath";
import GlacialUpheaval from "../../../src/parser/enrichers/monster/ScionOfThrym/GlacialUpheaval";
import ThunderousVortex from "../../../src/parser/enrichers/monster/ScionOfMemnor/ThunderousVortex";
import HeatedMaul from "../../../src/parser/enrichers/monster/Firegaunt/HeatedMaul";
import ThunderingStoneClub from "../../../src/parser/enrichers/monster/StoneGiantOfEvilEarth/ThunderingStoneClub";
import SearingScepter from "../../../src/parser/enrichers/monster/FireGiantOfEvilFire/SearingScepter";
import FurnaceArmor from "../../../src/parser/enrichers/monster/FireGiantForgecaller/FurnaceArmor";
import PhantasmalDuplicates from "../../../src/parser/enrichers/monster/CloakerMutate/PhantasmalDuplicates";
import Mindbreaker from "../../../src/parser/enrichers/monster/RefractionOfIlvaash/Mindbreaker";
import PsionicCrown from "../../../src/parser/enrichers/monster/PsionicAshenwight/PsionicCrown";
import RollingHills from "../../../src/parser/enrichers/monster/CradleOfTheHillScion/RollingHills";
import TimeBreath from "../../../src/parser/enrichers/monster/TimeDragon/TimeBreath";
import EnergyBolt from "../../../src/parser/enrichers/monster/PlanarIncarnate/EnergyBolt";
import PlanarExhalation from "../../../src/parser/enrichers/monster/PlanarIncarnate/PlanarExhalation";
import HarmfulBreath from "../../../src/parser/enrichers/monster/EnderDragon/HarmfulBreath";
import InvokeWeakness from "../../../src/parser/enrichers/monster/AurumachRilmani/InvokeWeakness";
import CommandingWords from "../../../src/parser/enrichers/monster/FatedShaker/CommandingWords";
import PlanarSmithing from "../../../src/parser/enrichers/monster/MindsEyeMatterSmith/PlanarSmithing";
import Destruction from "../../../src/parser/enrichers/monster/Creeper/Destruction";
import BlazeRod from "../../../src/parser/enrichers/monster/Blaze/BlazeRod";
import SpelljammingHelmInterface from "../../../src/parser/enrichers/monster/ClockworkHorror/SpelljammingHelmInterface";
import InvisibilityCloak from "../../../src/parser/enrichers/monster/StarLancer/InvisibilityCloak";
import RadiantBeam from "../../../src/parser/enrichers/monster/AstralElfAristocrat/RadiantBeam";
import BloodLeechBloodDrain from "../../../src/parser/enrichers/monster/BloodLeech/BloodDrain";
import ToxicMastery from "../../../src/parser/enrichers/monster/Lohezet/ToxicMastery";
import SeekerAugmentPhysicality from "../../../src/parser/enrichers/monster/IrdaSeeker/AugmentPhysicality";
import VeilKeeperAugmentPhysicality from "../../../src/parser/enrichers/monster/IrdaVeilKeeper/AugmentPhysicality";
import VeilWalk from "../../../src/parser/enrichers/monster/IrdaSeeker/VeilWalk";
import ObscuringMist from "../../../src/parser/enrichers/monster/IrdaVeilKeeper/ObscuringMist";
import EngulfingNightmare from "../../../src/parser/enrichers/monster/DreamEater/EngulfingNightmare";
import HellishChains from "../../../src/parser/enrichers/monster/Severin/HellishChains";
import IgniteEnemy from "../../../src/parser/enrichers/monster/Severin/IgniteEnemy";
import BrambleShot from "../../../src/parser/enrichers/monster/Vexahlia/BrambleShot";
import TouchOfLifeAndDeath from "../../../src/parser/enrichers/monster/ChampionOfRavens/TouchOfLifeAndDeath";
import Wraithstorm from "../../../src/parser/enrichers/monster/WraithrootTree/Wraithstorm";
import MagneticPulse from "../../../src/parser/enrichers/monster/CobaltGolem/MagneticPulse";
import ConductiveBody from "../../../src/parser/enrichers/monster/CobaltGolem/ConductiveBody";
import CastHealing from "../../../src/parser/enrichers/monster/Generic/CastHealing";
import ConcentrationAdvantage from "../../../src/parser/enrichers/monster/Generic/ConcentrationAdvantage";
import BrutalCritical from "../../../src/parser/enrichers/monster/Generic/BrutalCritical";
import CrushingVine from "../../../src/parser/enrichers/monster/Treefolk/CrushingVine";
import EntanglingGrowth from "../../../src/parser/enrichers/monster/TempestHart/EntanglingGrowth";
import LullabyOfHonks from "../../../src/parser/enrichers/monster/GooseMother/LullabyOfHonks";
import MalevolentFlare from "../../../src/parser/enrichers/monster/Witchkite/MalevolentFlare";
import MindWrackingHowl from "../../../src/parser/enrichers/monster/Witchstalker/MindWrackingHowl";
import MournfulKeening from "../../../src/parser/enrichers/monster/SpecterOfNight/MournfulKeening";
import ShiningStrike from "../../../src/parser/enrichers/monster/FaeriePathlighter/ShiningStrike";
import CapriciousStep from "../../../src/parser/enrichers/monster/HighFaeNoble/CapriciousStep";
import CallBlood from "../../../src/parser/enrichers/monster/HeraldOfBlood/CallBlood";
import CarnivorousCompulsion from "../../../src/parser/enrichers/monster/Blemmyes/CarnivorousCompulsion";
import CarrionBreath from "../../../src/parser/enrichers/monster/Gypsosphinx/CarrionBreath";
import CelestialBlessing from "../../../src/parser/enrichers/monster/Einherjar/CelestialBlessing";
import ChaosMutations from "../../../src/parser/enrichers/monster/RiftSwine/ChaosMutations";
import ChieftainsCommand from "../../../src/parser/enrichers/monster/OgreCorruptedChieftain/ChieftainsCommand";
import ChieftainsPresence from "../../../src/parser/enrichers/monster/KoboldChieftain/ChieftainsPresence";
import ChillingTouch from "../../../src/parser/enrichers/monster/SwarmOfSluaghs/ChillingTouch";
import CloakOfSwarms from "../../../src/parser/enrichers/monster/DemonLordAkyishigal/CloakOfSwarms";
import Coalesce from "../../../src/parser/enrichers/monster/BonepowderGhoul/Coalesce";
import CompellingVapors from "../../../src/parser/enrichers/monster/Oozasis/CompellingVapors";
import ConstrictingLunge from "../../../src/parser/enrichers/monster/GlassGator/ConstrictingLunge";
import ContagiousLightning from "../../../src/parser/enrichers/monster/AzzaGremlin/ContagiousLightning";
import CountingCompulsion from "../../../src/parser/enrichers/monster/RubezahlDemon/CountingCompulsion";
import CreateLuckyStone from "../../../src/parser/enrichers/monster/Nichny/CreateLuckyStone";
import CallToTheFuture from "../../../src/parser/enrichers/monster/EonicDrifter/CallToTheFuture";
import Absorption from "../../../src/parser/enrichers/monster/Generic/Absorption";
import MonolithGreatsword from "../../../src/parser/enrichers/monster/MonolithChampion/Greatsword";
import MonolithSlam from "../../../src/parser/enrichers/monster/MonolithChampion/Slam";
import DraconicBreath from "../../../src/parser/enrichers/monster/Ashwalker/DraconicBreath";
import DiligentSentinel from "../../../src/parser/enrichers/monster/EmptyCloak/DiligentSentinel";
import DiligentTracker from "../../../src/parser/enrichers/monster/ClockworkHound/DiligentTracker";
import DozensOfEyes from "../../../src/parser/enrichers/monster/RiftSwine/DozensOfEyes";
import DiscombobulatingBite from "../../../src/parser/enrichers/monster/AlehouseDrake/DiscombobulatingBite";
import DevilsInk from "../../../src/parser/enrichers/monster/InkDevil/DevilsInk";
import DisruptConcentration from "../../../src/parser/enrichers/monster/InkDevil/DisruptConcentration";
import DefensiveTransformation from "../../../src/parser/enrichers/monster/HulkingWhelp/DefensiveTransformation";
import DivisiveChatter from "../../../src/parser/enrichers/monster/Ratatosk/DivisiveChatter";
import DistortionGaze from "../../../src/parser/enrichers/monster/FearSmith/DistortionGaze";
import Distortion from "../../../src/parser/enrichers/monster/MalakbelDemon/Distortion";
import DuelistsMobility from "../../../src/parser/enrichers/monster/ShadowFeyDuelist/DuelistsMobility";
import Delight from "../../../src/parser/enrichers/monster/Strife/Delight";
import DevouringEmbrace from "../../../src/parser/enrichers/monster/SharkjawSkeleton/DevouringEmbrace";
import DeceptiveAdvice from "../../../src/parser/enrichers/monster/OrobasDevil/DeceptiveAdvice";
import DefilingSmear from "../../../src/parser/enrichers/monster/Bouda/DefilingSmear";
import DisintegratingGaze from "../../../src/parser/enrichers/monster/StarSpawnOfCthulhu/DisintegratingGaze";
import AbsorbSpell from "../../../src/parser/enrichers/monster/QueenOfWitches/AbsorbSpell";
import HealingTonic from "../../../src/parser/enrichers/monster/Millitaur/HealingTonic";
import EncourageDreams from "../../../src/parser/enrichers/monster/Sandman/EncourageDreams";
import ElementalLeaves from "../../../src/parser/enrichers/monster/DragonleafTree/ElementalLeaves";
import ExplosiveFlask from "../../../src/parser/enrichers/monster/KoboldAlchemist/ExplosiveFlask";
import ElectrifiedTendrils from "../../../src/parser/enrichers/monster/TuskedSkyfish/ElectrifiedTendrils";
import EnchantedArrows from "../../../src/parser/enrichers/monster/Aridni/EnchantedArrows";
import Enclose from "../../../src/parser/enrichers/monster/BerstucDemon/Enclose";
import EnervatingBlast from "../../../src/parser/enrichers/monster/Planewatcher/EnervatingBlast";
import EssenceOfRage from "../../../src/parser/enrichers/monster/Generic/EssenceOfRage";
import EnchantedCage from "../../../src/parser/enrichers/monster/DerroFetalSavant/EnchantedCage";
import EtherealLure from "../../../src/parser/enrichers/monster/AnglerWorm/EtherealLure";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs, setDnd5e61Features } from "../../_fixtures/ddb/stubs";
import type _MonsterFeatureSupport from "../../../src/parser/enrichers/monster/Generic/_MonsterFeatureSupport";

beforeEach(() => setMockSettings({ "enable-ddb-macro-region-behaviors": true, "add-ddb-macro-region-behaviors": true }));

beforeAll(() => installActivityConfigStubs());

function feature<T extends _MonsterFeatureSupport | LordlyPresence>(
  Enricher: new (options: ConstructorParameters<typeof DamageAura>[0]) => T,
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

describe("monster aura variants", () => {
  it.each([
    ["start", "turnStart", "5", 2],
    ["end", "turnEnd", "15", 4],
  ])("preserves %s timing, radius and dice", (edge, activation, radius, dice) => {
    const e = feature(
      DamageAura,
      "Fire Aura",
      `At the ${edge} of each of the test creature's turns, each creature in a ${radius}-foot Emanation takes 12 (${dice}d6) Fire damage.`,
    );
    expect(e.activity).toMatchObject({
      activationType: activation,
      noConsumeTargets: true,
      damageParts: [{ number: dice, denomination: 6, types: ["fire"] }],
      noTemplate: true,
      data: { target: { template: {} } },
    });
    expect(e.activity?.data?.behaviors).toBeUndefined();
    expect(e.additionalActivities.find((a) => a.init?.name === "Place Aura")?.build?.targetOverride?.template?.size).toBe(radius);
    expect(e.effects).toEqual([]);
  });
  it("reads an aura printed on 'each of its turns'", () => {
    const e = feature(DamageAura, "Test Spikes", "At the start of each of its turns, the test golem deals 3 (1d6) Piercing damage to any creature within 5 feet of it.");
    expect(e.activity).toMatchObject({ activationType: "turnStart", damageParts: [{ number: 1, denomination: 6, types: ["piercing"] }] });
  });

  it("does not apply owner-turn behavior to a target-turn variant", () => {
    const e = feature(DamageAura, "Fire Aura", "A creature starting its turn nearby takes 7 (2d6) Fire damage.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
  });
  it("separates legacy aura damage from contact damage and its smaller reach", () => {
    const e = feature(
      DamageAura,
      "Fire Aura",
      "At the start of each of the ember's turns, each creature within 20 feet of it takes 9 (2d8) fire damage. A creature touching it within 5 feet of it takes 4 (1d8) fire damage.",
    );
    expect(e.activity).toMatchObject({
      activationType: "turnStart",
      damageParts: [{ number: 2, denomination: 8 }],
      noTemplate: true,
    });
    expect(e.activity?.damageParts).toHaveLength(1);
    expect(e.additionalActivities[0]).toMatchObject({
      init: { id: "ddbAuraContact01", type: "damage" },
      build: {
        damageParts: [{ number: 1, denomination: 8 }],
        rangeOverride: { units: "ft", value: "5" },
        activationOverride: { type: "special" },
        targetOverride: { template: { type: "" } },
      },
      overrides: { noConsumeTargets: true, noeffect: true },
    });
    expect(e.effects).toEqual([]);
  });
  it("adds Burning only when the source explicitly ignites targets", () => {
    const e = feature(
      DamageAura,
      "Fire Aura",
      "At the end of each of the ember's turns, each creature in a 5-foot Emanation takes 3 (1d6) Fire damage. Creatures start burning.",
    );
    expect(e.effects[0]).toMatchObject({ statuses: ["Burning"], activityMatch: "Aura Damage" });
  });
});

describe("observer checks", () => {
  it.each([
    ["Mimicry", "Insight", "ins", 11],
    ["Transparent", "Perception", "prc", 17],
    ["Mimicry", "Survival", "sur", 15],
    ["Mimicry", "Animal Handling", "ani", 12],
  ])("uses the observer's %s check and source DC", (name, skill, associated, dc) => {
    const e = feature(ObserverCheck, name, `An observer makes a DC ${dc} Wisdom (${skill}) check.`);
    expect(e.activity?.data).toMatchObject({
      check: { ability: "wis", associated: [associated], dc: { formula: String(dc) } },
    });
  });
  it("leaves DC-less variants unchanged", () => {
    expect(feature(ObserverCheck, "Mimicry", "It repeats noises.").type).toBeNull();
  });
  it("names a disguise's check for what it discerns", () => {
    const e = feature(ObserverCheck, "Quick Disguise", "The test spy dons a disguise. An observer who studies it can make a DC 12 Intelligence (Investigation) check, seeing through it on a success.");
    expect(e.activity).toMatchObject({ name: "Discern Disguise", data: { check: { associated: ["inv"], dc: { formula: "12" } } } });
    expect(feature(ObserverCheck, "Transparent", "An observer makes a DC 12 Wisdom (Perception) check.").activity?.name).toBe("Notice Creature");
  });
});

describe("ongoing damage separation", () => {
  const text =
    "Hit: 8 (2d6 + 1) Bludgeoning damage. Until the grapple ends, the target takes 8 (2d6 + 1) Bludgeoning damage at the start of each of its turns.";
  it("does not infer a regurgitation save when its clause is absent", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      `DC 12 Constitution saving throw. ${text} The monster can regurgitate the target.`,
    );
    expect(e.additionalActivities.map((a) => a.init?.name)).toEqual(["Ongoing Damage"]);
  });
  it("keeps identical initial and tick formulas as separate occurrences", async () => {
    const e = feature(OngoingDamage, "Constricting Vine", text);
    e.document.system.activities = {
      attack: { _id: "attack", type: "attack", damage: { includeBase: true, parts: [{ number: 9 }] } },
    };
    e.document.effects = [{ _id: "held", name: "Held Conditions" }];
    await e.cleanup();
    expect(e.activities[0].damage).toMatchObject({ includeBase: false, parts: [{ number: 2, bonus: "1" }] });
    expect(e.activities[0].damage?.parts).toHaveLength(1);
    expect(e.additionalActivities[0].build?.damageParts).toHaveLength(1);
    expect(e.additionalActivities[0].build?.activationOverride?.condition).toContain("its turns");
    expect(e.additionalActivities[0].overrides).toMatchObject({ noConsumeTargets: true, noeffect: true });
    const held = e.effects[0];
    expect(held).toMatchObject({ name: "Held Conditions", activityTypesMatch: ["attack", "save", "utility"] });
    expect(held.activityMatch).toBeUndefined();
  });
  it("preserves an existing @mod part when it matches the source ability", () => {
    const e = feature(OngoingDamage, "Smother", text, {
      actionData: {
        baseAbility: "str",
        damageParts: [
          {
            damageString: "2d6 + @mod",
            damageTypes: ["bludgeoning"],
            damageHasMod: true,
            part: { number: 2, denomination: 6, bonus: "@mod", types: ["bludgeoning"] },
          },
        ],
      },
      ddbMonster: { npc: { system: { abilities: { str: { value: 12 } } } } },
    });
    expect(e.split?.initial[0].bonus).toBe("@mod");
  });
  it("keeps @mod on the hit and the printed bonus on the same roll repeated on later turns", () => {
    const e = feature(OngoingDamage, "Smother", text, {
      actionData: {
        baseAbility: "str",
        damageParts: [
          {
            damageString: "2d6 + @mod",
            damageTypes: ["bludgeoning"],
            damageHasMod: true,
            part: { number: 2, denomination: 6, bonus: "@mod", types: ["bludgeoning"] },
          },
        ],
      },
      ddbMonsterDamage: {
        recurringParts: [
          {
            damageString: "2d6 + 1",
            damageTypes: ["bludgeoning"],
            damageHasMod: false,
            part: { number: 2, denomination: 6, bonus: "1", types: ["bludgeoning"] },
          },
        ],
      },
      ddbMonster: { npc: { system: { abilities: { str: { value: 12 } } } } },
    });
    expect(e.split?.initial[0].bonus).toBe("@mod");
    expect(e.split?.ongoing[0].bonus).toBe("1");
  });
  it("retains the source monster's regurgitation save without spending another use", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      "Dexterity Saving Throw: DC 15. While swallowed, it takes 7 (2d6) Acid damage at the start of each of the test monster's turns. If the monster takes 20 damage, it makes a DC 12 Constitution saving throw at the end of that turn or regurgitates the target.",
    );
    const save = e.additionalActivities.find((a) => a.init?.name === "Regurgitate Save");
    expect(save?.build).toMatchObject({
      saveOverride: { ability: ["con"], dc: { formula: "12" } },
      targetOverride: { affects: { type: "self" } },
      generateConsumption: false,
    });
    expect(e.split?.initial).toEqual([]);
  });
  it("reads the regurgitation from its own sentence, not an earlier Constitution save", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      "If the target is grappled, it must succeed on a DC 19 Constitution saving throw or be swallowed. A swallowed creature takes 7 (2d6) acid damage at the start of each of the test worm's turns. If the worm takes 20 damage on a single turn, it must succeed on a DC 14 Constitution saving throw at the end of that turn or regurgitate the creature.",
    );
    const save = e.additionalActivities.find((a) => a.init?.id === "ddbRegurgitate01");
    expect(save?.build).toMatchObject({ saveOverride: { ability: ["con"], dc: { formula: "14" } } });
  });
  it("builds a regurgitation printed as a Constitution check as a check that carries the Prone", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      "A swallowed creature is blinded and restrained and takes 7 (2d6) acid damage at the start of each of the test worm's turns. If the worm takes 20 damage on a single turn, it must succeed on a DC 14 Constitution check at the end of that turn or regurgitate all swallowed creatures, which fall prone in a space within 10 feet of it.",
    );
    const check = e.additionalActivities.find((a) => a.init?.id === "ddbRegurgitate01");
    expect(check?.init).toMatchObject({ name: "Regurgitate Check", type: "check" });
    expect(check?.build).toMatchObject({ checkOverride: { ability: "con", dc: { formula: "14" } }, generateConsumption: false });
    expect(e.effects.find((effect) => effect.name === "Prone (regurgitated)")?.activityMatch).toBe("Regurgitate Check");
  });
  it("does not split an unrelated Vortex variant", () => {
    const e = feature(
      OngoingDamage,
      "Vortex",
      "Failure: 7 (2d6) Thunder damage. This vortex ends at the start of the monster's next turn.",
    );
    expect(e.split).toBeNull();
    expect(e.clearAutoEffects).toBe(false);
  });
  it("makes the optional grapple a separate non-damaging choice", () => {
    const e = feature(OngoingDamage, "Smother", text + " It can grapple instead of dealing damage.");
    const grapple = e.additionalActivities.find((a) => a.init?.id === "ddbGrappleAlt001");
    expect(grapple?.init?.name).toBe("Grapple Instead");
    // the held conditions link to the grapple alternative, never the damaging attack
    expect(e.effects[0].activityMatch).toBe("Grapple Instead");
    expect(e.effects[0].activityTypesMatch).toBeUndefined();
  });
});

describe("staged saves", () => {
  it.each([
    ["Sleep Breath", "Incapacitated", "Unconscious", 120],
    ["Petrifying Bite", "Restrained", "Petrified", 86400],
  ])("links %s stages independently", async (name, first, second, seconds) => {
    const duration = seconds === 120 ? "2 minutes" : "24 hours";
    const e = feature(
      StagedSave,
      name,
      `Constitution Saving Throw: DC 13. First Failure: ${first}. Second Failure: ${second} for ${duration}.`,
    );
    e.document.system.activities = {
      attack: { type: "attack" },
      first: { type: "save", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      second: { type: "save", _id: "ddbSecondSave001" },
    };
    await e.cleanup();
    expect(e.activities.map((a) => a.name)).toEqual([undefined, "First Save", undefined]);
    expect(e.effects[0]).toMatchObject({ activityTypesMatch: ["save"], activityIdsExclude: ["ddbSecondSave001"] });
    expect(e.effects[1].activityMatch).toBe(e.additionalActivities[0].init?.name);
    expect(e.effects[1].options?.durationSeconds).toBe(seconds);
    expect(e.additionalActivities[0].build?.generateConsumption).toBe(false);
    expect(e.activities[1].consumption?.targets).toHaveLength(1);
  });
  it("does not rewrite a single-stage legacy sleep", () => {
    const e = feature(
      StagedSave,
      "Sleep Breath",
      "DC 13 Constitution saving throw. On failure, fall Unconscious for 1 minute.",
    );
    expect(e.effects).toEqual([]);
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("wounds, healing and shared-name buffs", () => {
  it("models infernal HP loss as untyped damage on the target's turn", () => {
    const e = feature(
      InfernalWound,
      "Infernal Tail",
      "An infernal wound loses 9 (2d8) Hit Points at the start of each of its turns. The wound closes after 1 minute. Stanch it with a DC 16 Wisdom (Medicine) check.",
    );
    const [loss, stanch] = e.additionalActivities;
    expect(loss.init?.type).toBe("damage");
    expect(loss.build?.damageParts?.[0]).toMatchObject({ number: 2, denomination: 8, types: [] });
    expect(loss.build?.activationOverride?.type).toBe("special");
    expect(loss.build?.activationOverride?.condition).not.toMatch(/further hit/);
    expect(stanch.build?.checkOverride?.dc?.formula).toBe("16");
    const [tracker] = e.effects;
    expect(tracker.name).toBe("Infernal Wound");
    expect(tracker.activityTypesMatch).toEqual(["save", "attack"]);
    expect(tracker.activityMatch).toBeUndefined();
    expect(tracker.options?.durationSeconds).toBe(60);
  });
  it("reads the legacy infernal wound wording without a timer", () => {
    const e = feature(
      InfernalWound,
      "Glaive",
      "Hit: 8 (1d10 + 3) slashing damage. If the target is a creature other than an undead or a construct, it must succeed on a DC 12 Constitution saving throw or lose 5 (1d10) hit points at the start of each of its turns due to an infernal wound. Each time the devil hits the wounded target with this attack, the damage dealt by the wound increases by 5 (1d10). Any creature can take an action to stanch the wound with a successful DC 12 Wisdom (Medicine) check.",
    );
    const [loss, stanch] = e.additionalActivities;
    expect(loss.init?.type).toBe("damage");
    expect(loss.build?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 10, types: [] });
    expect(loss.build?.activationOverride?.condition).toMatch(/adds another 1d10/);
    expect(stanch.build?.checkOverride?.associated).toEqual(["med"]);
    expect(e.effects[0].options?.durationSeconds).toBeNull();
  });
  it("reads a dire wound with its speed penalty on the tracker", () => {
    const e = feature(
      InfernalWound,
      "Barbed Spear",
      "Hit: 8 (1d8 + 4) Piercing damage and the target receives a dire wound if it doesn't have one. While the target is wounded, its speed is reduced by 15 feet, and it loses 4 (1d8) Hit Points at the start of each of its turns. The wound closes after 2 minutes, or after a creature succeeds on a DC 13 Wisdom (Medicine) check.",
    );
    const [loss] = e.additionalActivities;
    expect(loss.init?.name).toBe("Dire Wound");
    expect(loss.build?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 8, types: [] });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects[0]).toMatchObject({ name: "Dire Wound", options: { durationSeconds: 120 }, changes: [{ key: "system.attributes.movement.bonus", value: "-15" }] });
  });
  it("leaves an ordinary glaive alone", () => {
    const e = feature(InfernalWound, "Glaive", "Hit: 8 (1d10 + 3) slashing damage.");
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
  it("keeps War Cry's temporary HP and source-turn advantage distinct", () => {
    const e = feature(
      WarCry,
      "War Cry",
      "One creature gains 9 (2d6 + 2) Temporary Hit Points and has Advantage on attack rolls until the start of the caller's next turn.",
    );
    expect(e.type).toBe("heal");
    expect(e.healing).toMatchObject({ number: 2, denomination: 6, bonus: "2", types: ["temphp"] });
    expect(e.effects[0].options?.expiry).toBe("sourceStart");
  });
  it("does not give AC to a Counterattack variant that only attacks", () => {
    const e = feature(Counterattack, "Counterattack", "Response: The captain makes a weapon attack.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
  it("declines a melee-only AC bonus rather than raising AC against every attack", () => {
    const e = feature(
      Counterattack,
      "Counterattack",
      "It adds 4 to its AC against melee attack rolls until the start of its next turn.",
    );
    expect(e.effects).toEqual([]);
  });
  it.each([
    ["The test creature adds 3 to its AC against one melee attack that would hit it. To do so, the test creature must see the attacker and be wielding a melee weapon.", "3"],
    ["Trigger: The test creature is hit by a melee attack roll while holding a weapon. Response: The test creature adds 2 to its AC against that attack, possibly causing it to miss.", "2"],
    ["Test Pair add 2 to their AC against one melee attack that would hit them.", "2"],
    ["Response: Test Hero adds 4 to his Armor Class against that attack, possibly causing it to miss.", "4"],
    ["The test lord increases his AC by 6 against one attack that would hit him.", "6"],
  ])("gives Parry its AC on itself until its next turn, ending once attacked: %s", (text, amount) => {
    const e = feature(Parry, "Parry", text);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Parry", targetSelf: true });
    expect(e.effects).toMatchObject([{
      name: "Parry: Benefit",
      activityMatch: "Parry",
      changes: [{ key: "system.attributes.ac.bonus", value: amount }],
      options: { expiry: "sourceStart" },
      daeSpecialDurations: ["isAttacked"],
    }]);
  });
  it("leaves a rolled Parry bonus to the description", () => {
    const e = feature(Parry, "Parry", "He can roll a d6 and add the number rolled to his AC against the triggering attack.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
  it("uses a utility roll for damage reduction", () => {
    const e = feature(
      DeflectMissile,
      "Deflect Missile",
      "It reduces the damage it takes from the attack by 8 (1d10 + 3).",
    );
    expect(e.additionalActivities[0]).toMatchObject({
      init: { type: "utility" },
      build: { rollOverride: { formula: "1d10 + 3" } },
    });
  });
  it("conditions the damage reduction on the reaction's trigger, else its text", async () => {
    const text = "Trigger: The test giant is hit by a thrown rock. Response: It reduces the damage it takes from the attack by 8 (1d10 + 3).";
    const reduced = async (parser: Record<string, unknown>) => {
      const e = feature(DeflectMissile, "Deflect Missile", text, parser);
      e.document.system.activities = {
        save: { _id: "save", type: "save", activation: { type: "reaction", value: 1, condition: "" }, consumption: { targets: [], spellSlot: false } },
        ddbDeflectRoll01: { _id: "ddbDeflectRoll01", type: "utility", activation: { type: "special", value: null, condition: "" } },
      };
      await e.cleanup();
      return e.document.system.activities.ddbDeflectRoll01.activation;
    };
    expect(await reduced({ reactionTrigger: "The test giant is hit by a thrown rock." }))
      .toMatchObject({ type: "reaction", condition: "The test giant is hit by a thrown rock." });
    expect((await reduced({})).condition).toBe(text);
  });
  it("keeps charming melody free of damage", () => {
    const e = feature(
      FeyMelody,
      "Fey Melody",
      "Wisdom Saving Throw: DC 14. Charming. Charmed for 1 minute. Frightening. 9 (2d6 + 2) Psychic damage and Frightened for 1 minute.",
    );
    expect(e.activity?.removeDamageParts).toBe(true);
    expect(e.additionalActivities[0].overrides?.damageParts).toMatchObject([{ number: 2, types: ["psychic"] }]);
  });
});

describe("shared grapple name guards", () => {
  it("adds both conditions for a simple restraining hit", () => {
    const e = feature(
      GrappleConditions,
      "Claws",
      "If the target is a Large or smaller creature, it has the Grappled condition, and it has the Restrained condition until the grapple ends.",
    );
    expect(e.effects[0].statuses).toEqual(["Grappled", "Restrained"]);
    expect(e.effects[0].activityTypesMatch).toEqual(["attack"]);
  });
  it("does not attach a grapple to an unrelated claw rider", () => {
    const e = feature(
      GrappleConditions,
      "Claws",
      "If the target is a Large or smaller creature, it has the Prone condition.",
    );
    expect(e.clearAutoEffects).toBe(false);
    expect(e.effects).toEqual([]);
  });
});

it("keeps a lowercase daily limit on the maneuver utility", async () => {
  const e = feature(Maneuver, "Maneuver", "An ally may use a reaction to move without provoking an attack.", {
    fullName: "Maneuver (2/day)",
  });
  e.document.system.activities = { maneuver: { name: "Maneuver", type: "utility" } };
  await e.cleanup();
  expect(e.document.system.uses).toMatchObject({ max: "2", recovery: [{ period: "day" }] });
  expect(e.activities[0].consumption?.targets).toEqual([
    { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
  ]);
  expect(e.activity?.noTemplate).toBe(true);
});

describe("Consume Life effect links", () => {
  it("links the death rider to the save by type, never the healing roll", () => {
    const e = feature(ConsumeLife, "Consume Life", "DC 12 Constitution saving throw. On a failure, the target dies.");
    expect(e.effects[0]).toMatchObject({ name: "Consumed Life", activityTypesMatch: ["save"] });
    expect(e.effects[0].activityMatch).toBeUndefined();
  });
});

describe("monster StatusRider", () => {
  it("applies a shared-name rider only when the feature carries its wording", () => {
    const gasSpore = feature(StatusRider, "Tendril", "Melee Attack Roll: +0, reach 5 ft. Hit: 3 (1d6) Poison damage, and the target has the Poisoned condition until the end of its next turn.");
    expect(gasSpore.effects).toHaveLength(1);
    expect(gasSpore.effects[0].statuses).toEqual(["Poisoned"]);
    expect(gasSpore.clearAutoEffects).toBe(true);

    // a Roper's Tendril grapples; it keeps whatever the parser built
    const roper = feature(StatusRider, "Tendril", "Melee Weapon Attack: +7 to hit, reach 50 ft., one creature. Hit: The target is grappled (escape DC 15).");
    expect(roper.effects).toEqual([]);
    expect(roper.clearAutoEffects).toBe(false);
  });

  it("matches Charming's charm and incapacitation across sentences, and not an unrelated Charming", () => {
    const satyr = feature(StatusRider, "Charming", "The target has the Charmed condition for 1 minute. While Charmed, the target has the Incapacitated condition.");
    expect(satyr.effects[0].statuses).toEqual(["Charmed", "Incapacitated"]);
    const redirect = feature(StatusRider, "Charming (3/Day)", "When a creature makes an attack against the wizard, the creature must succeed on a DC 14 Wisdom saving throw or target the next closest creature.");
    expect(redirect.effects).toEqual([]);
  });

  it("keeps the 2024 speed penalties off the 2014 stat blocks of the same name", () => {
    const text = "Hit: 14 (2d8 + 5) Piercing damage plus 10 (3d6) Cold damage. Until the end of the devil's next turn, the target can't take Reactions and its Speed decreases by 10 feet.";
    expect(feature(StatusRider, "Ice Spear", text).effects).toHaveLength(1);
    const legacy = makeEnricherData(StatusRider, { name: "Ice Spear", actions: null, is2014: true, ddbParser: { strippedHtml: text } });
    expect(legacy.effects).toEqual([]);
    expect(legacy.clearAutoEffects).toBe(false);
  });

  it("applies a rider only when the text names its statuses", () => {
    expect(feature(StatusRider, "Brutal Gore", "Hit: 9 (1d10 + 4) Piercing damage, and the target has the Prone condition.").effects[0].statuses).toEqual(["Prone"]);
    // the 2014 Repulsion Breath pushes without knocking prone
    expect(feature(StatusRider, "Repulsion Breath", "On a failed save, the creature is pushed 60 feet away from the dragon.").effects).toEqual([]);
  });

  it("ends a rider of a minute or less on the turn edge its text names", () => {
    const sourceStart = feature(StatusRider, "Faerie Dust", "Each creature in the cloud must succeed on a DC 13 Wisdom saving throw or have the Charmed condition until the start of the test sprite's next turn.");
    expect(sourceStart.effects[0].options).toMatchObject({ durationSeconds: 60, expiry: "sourceStart" });
    const targetEnd = feature(StatusRider, "Freezing Burst", "Failure: 10 (3d6) Cold damage, and the target's Speed is 0 until the end of its next turn.");
    expect(targetEnd.effects[0].options).toMatchObject({ durationSeconds: 6, expiry: "targetEnd" });
    // a day-long curse keeps its duration, whatever turn the text mentions
    const curse = feature(StatusRider, "Restless Touch", "Failure: The target is cursed until the end of its next turn passes a day later.");
    expect(curse.effects[0].options).toMatchObject({ durationSeconds: 86400 });
    expect(curse.effects[0].options).not.toHaveProperty("expiry");
  });

  it("asks midi-qol for one rider where the monster picks or rolls which applies", () => {
    const either = feature(StatusRider, "Faerie Dust", "Hit: 2 Radiant damage, and the target has the Charmed or Poisoned condition (the test sprite's choice) until the start of the test sprite's next turn.");
    expect(either.effects).toHaveLength(2);
    expect(either.activity).toMatchObject({ data: { midiProperties: { chooseEffects: true } }, primaryOnly: true });
    // a pick-one name whose text leaves a single rider has nothing to choose between
    const lone = feature(StatusRider, "Psychic Warp", "Hit: 9 (2d8) Psychic damage, and the target has the Charmed condition until the start of the test psion's next turn.");
    expect(lone.effects).toHaveLength(1);
    expect(lone.activity).toBeNull();
    // a name outside the pick-one set is left alone
    expect(feature(StatusRider, "Tendril", "Hit: 3 (1d6) Poison damage, and the target has the Poisoned condition until the end of its next turn.").activity).toBeNull();
  });

  it("reads Giggling Magic's die from the text", () => {
    const dieOf = (text: string) => feature(StatusRider, "Giggling Magic", text).effects[0].changes?.map((change) => change.value);
    expect(new Set(dieOf("Failure: The target giggles and rolls 1d8 whenever it makes an attack roll or ability check, subtracting the number rolled, until the end of its next turn."))).toEqual(new Set(["-1d8"]));
    expect(new Set(dieOf("Failure: The target giggles until the end of its next turn."))).toEqual(new Set(["-1d6"]));
  });

  it("names the effect without the feature's recharge suffix", () => {
    expect(feature(StatusRider, "Euphoria Breath (Recharge 5-6)", "Failure: The target has the Incapacitated condition until the end of its next turn.").effects[0].name)
      .toBe("Euphoria Breath: Incapacitated");
  });
});

describe("hit point loss as a plain roll", () => {
  it("rolls an attached bloodsucker's loss at the start of its turns, outside the weapon's damage", () => {
    const e = feature(StirgeBloodDrain, "Blood Drain", "Melee Weapon Attack: +3 to hit, reach 5 ft., one creature. Hit: 4 (1d4 + 2) piercing damage, and the test bat latches on. Once latched, at the start of each of the test bat's turns, the target loses 4 (1d4 + 2) hit points.");
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Blood Loss", type: "utility" });
    expect(extra.build).toMatchObject({
      generateRoll: true,
      generateDamage: false,
      rollOverride: { formula: "1d4 + 2" },
      activationOverride: { type: "turnStart" },
    });
  });

  it("adds nothing when the text names no loss", () => {
    expect(feature(StirgeBloodDrain, "Blood Drain", "Melee Weapon Attack: +3 to hit, reach 5 ft., one creature. Hit: 4 (1d4 + 2) piercing damage.").additionalActivities).toEqual([]);
  });

  it("turns an attached leech's drain into a plain roll", () => {
    const e = feature(BloodLeechBloodDrain, "Blood Drain", "While stuck to a host, the test leech sucks hard: the attached creature loses 7 (2d6) Hit Points.");
    expect(e.type).toBe("utility");
    expect(e.activity?.data).toMatchObject({ roll: { formula: "2d6" } });
  });
});

describe("ongoing damage with bare dice", () => {
  it("splits dice printed with no average off the save as the ongoing roll", async () => {
    const e = feature(OngoingDamage, "Caustic Spores", "A failed DC 11 Dexterity save means 1d4 acid damage at the start of each of the fungus's turns.");
    expect(e.split).toMatchObject({ initial: [], ongoing: [{ number: 1, denomination: 4, types: ["acid"] }] });
    e.document.system.activities = { save: { _id: "save", type: "save", damage: { includeBase: true, parts: [{ number: 1 }] } } };
    await e.cleanup();
    expect(e.activities[0].damage).toMatchObject({ includeBase: false, parts: [] });
    expect(e.additionalActivities[0].build?.activationOverride?.type).toBe("turnStart");
  });

  it("prefers averaged tokens when the text prints them", () => {
    const e = feature(OngoingDamage, "Spores", "Hit: 5 (1d6 + 2) piercing damage, and the target takes 3 (1d6) poison damage at the start of each of its turns. 1d6 fire damage.");
    expect(e.tokens.map((token) => token.type)).toEqual(["piercing", "poison"]);
  });
});

describe("monster next-attack Disadvantage", () => {
  const hit = "Melee Attack Roll: +5, reach 5 ft. Hit: 7 (1d8 + 3) Bludgeoning damage, and the target has Disadvantage on the next attack roll it makes before the end of its next turn.";

  it("puts one Disadvantage on the hit, ending at the turn edge the text names", () => {
    const e = feature(NextAttackDisadvantage, "Club", hit, { isAttack: true, isSave: false });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0]).toMatchObject({
      name: "Club: Disadvantage",
      activityTypesMatch: ["attack"],
      options: { expiry: "targetEnd" },
      daeSpecialDurations: ["1Attack"],
    });
    expect(e.effects[0].changes?.[0]).toMatchObject({ key: "attack", type: "dnd5e.advantage", value: "-1" });
  });

  it("rides on the save when one sits beside the hit, and reads the monster's turn edge", () => {
    const text = "Hit: 5 (1d4 + 3) Slashing damage, and the target must make a DC 12 Constitution saving throw. On a failed save, the target has disadvantage on the next attack roll it makes before the start of the test cat's next turn.";
    const e = feature(NextAttackDisadvantage, "Claw", text, { isAttack: true, isSave: true });
    expect(e.effects[0]).toMatchObject({ activityTypesMatch: ["save"], options: { expiry: "sourceStart" } });
  });

  it("reads the possessive wording, on a hit and on a failed save", () => {
    const hitText = "Hit: 6 (1d6 + 3) Piercing damage. The target has Disadvantage on its next attack roll before the start of the test scout's next turn.";
    expect(feature(NextAttackDisadvantage, "Javelin", hitText, { isAttack: true }).effects[0])
      .toMatchObject({ activityTypesMatch: ["attack"], options: { expiry: "sourceStart" } });
    const saveText = "Failure: 7 (2d6) Psychic damage, and the creature has Disadvantage on its next attack roll before the end of the test merrow's next turn.";
    expect(feature(NextAttackDisadvantage, "Taunt", saveText, { isSave: true }).effects[0])
      .toMatchObject({ activityTypesMatch: ["save"], options: { expiry: "sourceEnd" } });
    expect(NextAttackDisadvantage.matches("Saber", "Hit: 7 (1d8 + 3) slashing damage, and the target has disadvantage on their next attack roll made before the start of the test raider's next turn.")).toBe(true);
    // with no end, or on more than attacks, it is left to the parser
    expect(NextAttackDisadvantage.matches("Slam", "Hit: 10 (2d6 + 3) bludgeoning damage, and the target has disadvantage on their next attack roll.")).toBe(false);
    expect(NextAttackDisadvantage.matches("Buzz", "it has disadvantage on its next attack roll, saving throw, or ability check.")).toBe(false);
  });

  it("reads a bare 'before X's next turn' as the start of it", () => {
    const text = "Hit: 10 (1d6 + 7) Piercing damage, and the target has disadvantage on the next attack roll it makes before Testra's next turn.";
    expect(feature(NextAttackDisadvantage, "Shortsword", text, { isAttack: true }).effects[0].options?.expiry).toBe("sourceStart");
  });

  it("matches only the next-attack wording", () => {
    expect(NextAttackDisadvantage.matches("Club", hit)).toBe(true);
    // Vicious Mockery has its own generic
    expect(NextAttackDisadvantage.matches("Vicious Mockery (Cantrip)", hit)).toBe(false);
    // a pick from a list of riders is left to the parser
    expect(NextAttackDisadvantage.matches("Longbow", `${hit} The test knight can apply one of the following masteries.`)).toBe(false);
    // Disadvantage on more than attacks, or only this turn
    expect(NextAttackDisadvantage.matches("Gaze", "Failure: The target has disadvantage on the next attack roll, ability check, or saving throw it makes before the start of the test automaton's next turn.")).toBe(false);
    expect(NextAttackDisadvantage.matches("Shrapnel", "On a failed save, the creature has disadvantage on the next attack roll it makes this turn.")).toBe(false);
  });
});

describe("Animal Lord Lordly Presence", () => {
  const lead = "Wisdom Saving Throw: DC 14, any enemy that starts its turn in a 20-foot Emanation originating from the test monarch. Failure, by variant: ";
  const captivated = "Captivated. Charmed, and so Incapacitated, until the end of its next turn. ";
  const fearful = "Fearful. Frightened until the end of its next turn. ";
  const mired = "Mired. 7 (2d6) Psychic damage, then a d4 off its saving throws until the end of its next turn.";

  it("gives the base stat block an activity per option, used on a failed save, and a save that rolls nothing", () => {
    const e = feature(LordlyPresence, "Lordly Presence", `${lead}${captivated}${fearful}${mired}`, { isSave: true });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.activity).toMatchObject({ removeDamageParts: true });
    const options = e.additionalActivities.filter((activity) => ["Captivated", "Fearful", "Mired"].includes(activity.init?.name ?? ""));
    expect(options.map((activity) => [activity.init?.name, activity.init?.type])).toEqual([["Captivated", "utility"], ["Fearful", "utility"], ["Mired", "damage"]]);
    for (const activity of options) expect(activity.init?.id).toHaveLength(16);
    expect(options[2].build?.damageParts).toMatchObject([{ number: 2, denomination: 6, types: ["psychic"] }]);
    expect(e.effects.map((effect) => [effect.name, effect.activityMatch])).toEqual([
      ["Captivated: Charmed and Incapacitated", "Captivated"],
      ["Fearful: Frightened", "Fearful"],
      ["Mired: Bewildered", "Mired"],
    ]);
    for (const effect of e.effects) expect(effect.options).toMatchObject({ expiry: "targetEnd" });
    expect(e.effects[2].changes?.[0]).toMatchObject({ key: "system.rolls.ability.save.bonus", value: "-1d4" });
  });

  it("puts a variant's one option on its save", () => {
    const e = feature(LordlyPresence, "Lordly Presence", `${lead}${fearful}`, { isSave: true });
    expect(e.effects.map((effect) => [effect.statuses, effect.activityTypesMatch])).toEqual([[["Frightened"], ["save"]]]);
    expect(e.activity).not.toHaveProperty("removeDamageParts");
    expect(e.additionalActivities.map((activity) => activity.init?.name)).not.toContain("Fearful");
  });
});

describe("MM 2024 monster enrichers", () => {
  it("offers the half-dragon's chosen damage types on its breath and claw", () => {
    const breath = feature(HalfDragonBreath, "Dragon's Breath (Recharge 5-6)", "The test drake breathes on everything in a 15-foot cone, which saves (DC 12) or takes 21 (6d6) damage of the type chosen for the Draconic Origin trait, half as much on a success.");
    expect((breath.activity?.data as { damage?: unknown } | undefined)?.damage).toMatchObject({
      onSave: "half",
      parts: [{ number: 6, denomination: 6, types: ["acid", "cold", "fire", "lightning", "poison"] }],
    });
    const claw = feature(HalfDragonClaw, "Claw", "Melee Attack Roll: +4, reach 5 ft. Hit: 4 (1d4 + 2) Piercing damage plus 3 (1d6) damage of the type chosen for the Draconic Origin trait.");
    expect((claw.activity?.data as { damage?: { parts?: unknown } } | undefined)?.damage?.parts).toMatchObject([{ number: 1, denomination: 6, types: ["acid", "cold", "fire", "lightning", "poison"] }]);
    expect(feature(HalfDragonClaw, "Claw", "Melee Attack Roll: +4, reach 5 ft. Hit: 4 (1d4 + 2) Piercing damage.").activity).toBeNull();
  });

  it("gives the crime lord's aim Advantage on its next attack and the hit's extra roll", () => {
    const e = feature(DeadlyAim, "Deadly Aim", "For its next attack this turn the test thug rolls with Advantage. On a hit, that attack deals an extra 14 (4d6) Poison damage.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "self", activationType: "bonus" });
    expect(e.effects[0]).toMatchObject({ activityTypesMatch: ["utility"], daeSpecialDurations: ["1Attack"], options: { expiry: "turnEnd" } });
    expect(e.effects[0].changes?.[0]).toMatchObject({ key: "attack", type: "dnd5e.advantage", value: "1" });
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Extra Damage", type: "damage" });
    expect(extra.init?.id).toHaveLength(16);
    expect(extra.build).toMatchObject({ allowCritical: true, damageParts: [{ number: 4, denomination: 6, types: ["poison"] }] });
  });

  it("puts the yochlol's escape save around its arrival space", () => {
    const e = feature(ToxicEscape, "Toxic Escape", "The test demon teleports up to 30 feet. Constitution Saving Throw: DC 15, each creature within 5 feet of its destination space.");
    expect(e.activity.data).toMatchObject({ range: { units: "self" }, target: { template: { type: "radius", size: "5" } } });
  });

  it("curses the revenant's quarry with no duration", () => {
    const e = feature(VowOfRevenge, "Vow of Revenge (1/Day)", "The test revenant curses one creature it can see within 30 feet of itself.");
    expect(e.effects[0]).toMatchObject({ statuses: ["Cursed"], activityTypesMatch: ["utility"] });
    expect(e.effects[0].options).not.toHaveProperty("durationSeconds");
  });
});

describe("Ravenloft and Witchlight monster enrichers", () => {
  it("incapacitates a creature failing the hex until the end of its next turn", () => {
    const e = feature(BeguilingHex, "Beguiling Hex (Recharge 5-6)", "The test horror hums. Nearby creatures roll a DC 12 Wisdom saving throw; a failure means 9 (2d8) psychic damage and being incapacitated.");
    expect(e.effects).toMatchObject([{ statuses: ["Incapacitated"], activityTypesMatch: ["save"], options: { expiry: "targetEnd" } }]);
  });

  it("moves the bile's damage off the save into a start-of-turn roll", () => {
    const e = feature(BileHex, "Bile Hex (Recharge 5-6)", "The test horror spits goo, and a creature failing a DC 12 Dexterity saving throw is gooey. A gooey creature takes 9 (2d8) acid damage at the start of each of its turns.");
    expect(e.split?.initial).toEqual([]);
    expect(e.additionalActivities[0].build).toMatchObject({
      activationOverride: { type: "turnStart" },
      damageParts: [{ number: 2, denomination: 8, types: ["acid"] }],
    });
    expect(e.effects).toMatchObject([{ name: "Bile Hex: Covered in Bile", activityTypesMatch: ["save"] }]);
    expect(e.effects[0].statuses).toBeUndefined();
    expect(e.clearAutoEffects).toBe(true);
  });

  it("poisons a creature failing the burst and rolls the larvae on its turns", () => {
    const e = feature(LarvalBurst, "Larval Burst (1/Day)", "The test grub bursts, and a creature failing a DC 11 Constitution saving throw is poisoned. The grubs inside it deal 3 (1d6) poison damage at the start of each of its turns.");
    expect(e.split?.initial).toEqual([]);
    expect(e.additionalActivities[0].build?.damageParts).toMatchObject([{ number: 1, denomination: 6, types: ["poison"] }]);
    expect(e.effects).toMatchObject([{ statuses: ["Poisoned"], activityTypesMatch: ["save"] }]);
  });

  it("deafens on a failed save and blinds as long on one failed by 5", () => {
    const e = feature(RealityStealingHex, "Reality-Stealing Hex (Recharge 5-6)", "The test horror whispers.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects.map((effect) => effect.statuses)).toEqual([["Deafened"], ["Blinded"]]);
    expect(e.effects.map((effect) => effect.name)).toEqual(["Reality-Stealing Hex: Deafened", "Blinded (fails by 5 or more)"]);
    expect(e.effects.every((effect) => effect.options?.expiry === "targetEnd")).toBe(true);
  });

  it("makes each implement an activity used on the failed save", () => {
    const e = feature(DeadlyShaping, "Deadly Shaping (Recharge 5-6)", "A creature within 60 feet of the test golem must make a DC 14 Dexterity saving throw. If the saving throw fails, the creature is struck by one of the following: Flying Stone. The target takes 9 (2d8) bludgeoning damage and is incapacitated until the start of the test golem's next turn. Scything Shrapnel. The target takes 7 (2d6) slashing damage. At the start of each of its turns, the target takes 3 (1d6) necrotic damage from the wound.");
    expect(e.activity).toEqual({ removeDamageParts: true });
    const extras = e.additionalActivities;
    expect(extras.map((a) => a.init?.name)).toEqual(["Flying Stone", "Scything Shrapnel", "Shrapnel Wound"]);
    expect(extras.every((a) => a.init?.id?.length === 16)).toBe(true);
    expect(extras.map((a) => a.build?.damageParts?.[0]?.types)).toEqual([["bludgeoning"], ["slashing"], ["necrotic"]]);
    expect(extras[2].build?.activationOverride?.type).toBe("turnStart");
    expect(extras[0].overrides?.noeffect).toBeUndefined();
    expect(e.effects).toMatchObject([
      { statuses: ["Incapacitated"], activityMatch: "Flying Stone", options: { expiry: "sourceStart" } },
      { activityMatch: "Scything Shrapnel" },
    ]);
  });

  it("splits the echoes' damage from the target's", () => {
    const e = feature(SufferingEchoes, "Suffering Echoes", "The target must make a DC 12 Wisdom saving throw. On a failed save, the target takes 6 (1d12) psychic damage, and up to three other creatures within 30 feet of the target each take 4 (1d8) psychic damage.");
    expect(e.activity).toMatchObject({ removeDamageParts: true, damageParts: [{ number: 1, denomination: 12 }], data: { damage: { onSave: "none" } } });
    const [echoes] = e.additionalActivities;
    expect(echoes.build).toMatchObject({
      damageParts: [{ number: 1, denomination: 8, types: ["psychic"] }],
      targetOverride: { affects: { count: "3", choice: true } },
      rangeOverride: { units: "spec", special: "Within 30 feet of the target" },
    });
  });

  it("takes a d4 off the foretold creature's next attack or save", () => {
    const e = feature(ForetellingTouch, "Foretelling Touch", "Melee Spell Attack: +5 to hit, reach 5 ft., one creature. Hit: 5 (1d10) psychic damage, and the target subtracts a d4 from the next attack roll or saving throw it makes before the start of the test seer's next turn.");
    const [effect] = e.effects;
    expect(effect).toMatchObject({ activityTypesMatch: ["attack"], daeSpecialDurations: ["1Attack", "isSave"], options: { expiry: "sourceStart" } });
    expect(effect.changes?.map((change) => change.key)).toEqual([
      "system.rolls.attack.mwak.bonus", "system.rolls.attack.rwak.bonus", "system.rolls.attack.msak.bonus",
      "system.rolls.attack.rsak.bonus", "system.rolls.ability.save.bonus",
    ]);
    expect(effect.changes?.every((change) => change.value === "-1d4")).toBe(true);
  });

  it("aims the redirected spell at one creature with no area", () => {
    expect(feature(SpellRedirection, "Spell Redirection", "The test swarm sends a missed spell at another creature within 30 feet.").activity)
      .toEqual({ targetType: "creature", targetCount: "1", noTemplate: true });
  });

  it("grants the dust's flying speed for a minute", () => {
    const e = feature(PixieDust, "Pixie Dust (1/Day)", "The test sprite sprinkles glitter, and the creature gains a flying speed of 20 feet for 1 minute.");
    expect(e.effects[0]).toMatchObject({ options: { durationSeconds: 60 }, changes: [{ key: "system.attributes.movement.speeds.fly", value: "20" }] });
  });

  it("shrinks the hag to Tiny with her Stealth and Strength rolls", () => {
    const e = feature(AlterSize, "Alter Size", "The test hag shrinks herself to Tiny size or returns to her normal size.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "self", removeDamageParts: true });
    expect(e.effects[0].changes?.map((change) => change.key)).toEqual([
      "system.traits.size", "system.skills.ste.roll.mode", "system.abilities.str.check.roll.mode", "system.abilities.str.save.roll.mode",
    ]);
  });

  it("possesses without a condition", () => {
    const e = feature(FeyBeguilement, "Fey Beguilement (Costs 3 Actions)", "The target must succeed on a DC 15 Charisma saving throw or be possessed by a fey spirit.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ name: "Fey Beguilement: Possessed", activityTypesMatch: ["save"] }]);
    expect(e.effects[0].statuses).toBeUndefined();
  });

  it("gives the feint Advantage and a weapon-typed extra roll", () => {
    const e = feature(Feint, "Feint (Recharge 5-6)", "The test duelist has advantage on its next attack roll this turn. If that attack hits, the target takes an extra 3 (1d6) damage of the weapon's type.");
    expect(e.type).toBe("utility");
    expect(e.effects[0]).toMatchObject({ daeSpecialDurations: ["1Attack"], options: { expiry: "turnEnd" } });
    const [extra] = e.additionalActivities;
    expect(extra.init?.id).toHaveLength(16);
    expect(extra.build).toMatchObject({ allowCritical: true, damageParts: [{ number: 1, denomination: 6, types: ["piercing", "slashing"] }] });
    expect(feature(Feint, "Feint", "The test duelist has advantage on its next attack roll this turn.").additionalActivities).toEqual([]);
  });

  it("rolls the salt's dice once", () => {
    const e = feature(SaltOsmosis, "Salt Osmosis", "The test slug takes 1d6 necrotic damage when salted, and another 1d6 necrotic damage at the start of its next turn.");
    expect(e.activity).toMatchObject({ targetType: "self", noTemplate: true, removeDamageParts: true, damageParts: [{ number: 1, denomination: 6, types: ["necrotic"] }] });
    expect(feature(SaltOsmosis, "Salt Osmosis", "The test slug dislikes salt.").activity).toBeNull();
  });

  it("casts from the staff without adding up the spells' damage", () => {
    const e = feature(StaffSpell, "Staff Spell", "The test wizard casts fireball (8d6 fire damage) or lightning bolt (8d6 lightning damage) from its staff.");
    expect(e.type).toBe("utility");
    expect(e.activity).toEqual({ removeDamageParts: true });
  });

  it("offers the gleaming blade's Blinded as its own activity, not on every hit", () => {
    const e = feature(Steel, "Steel", "Melee Weapon Attack: +5 to hit. Hit: 7 (1d8 + 3) slashing damage. Once on each of its turns, the test knight can blind the target until the start of its next turn.");
    const [gleam] = e.additionalActivities;
    expect(gleam.init).toMatchObject({ name: "Gleaming Blade", type: "utility" });
    expect(gleam.init?.id).toHaveLength(16);
    expect(gleam.overrides?.noeffect).toBeUndefined();
    expect(e.effects).toMatchObject([{ statuses: ["Blinded"], activityMatch: "Gleaming Blade", options: { expiry: "sourceStart" } }]);
    expect(e.effects[0].activityTypesMatch).toBeUndefined();
  });

  it("turns the wizard invisible and teleports it", () => {
    const e = feature(EldritchEscape, "Eldritch Escape", "When the test wizard takes damage, it turns invisible and teleports up to 40 feet to an unoccupied space it can see.");
    const [teleport] = e.additionalActivities;
    expect(teleport.init).toMatchObject({ type: "teleport" });
    expect(teleport.build?.rangeOverride).toMatchObject({ value: "40", units: "ft" });
    expect(e.effects[0]).toMatchObject({ statuses: ["Invisible"], daeSpecialDurations: ["1Attack", "1Spell"], options: { expiry: "turnStart" } });
  });

  it("brands the hit creature for a day", () => {
    const e = feature(BrandingIron, "Branding Iron", "Melee Weapon Attack: +5 to hit. Hit: 7 (2d6) fire damage, and the target is branded.");
    expect(e.effects).toMatchObject([{ activityTypesMatch: ["attack"], options: { durationSeconds: 86400 } }]);
  });
});

describe("Strixhaven monster enrichers", () => {
  it("moves the self damage for ending inside an object off the creatures' save", () => {
    const e = feature(EndsInsideDamage, "Mist Step (Costs 2 Actions)", "The test drake becomes mist and moves through creatures. A creature it moves through must succeed on a DC 15 Constitution saving throw or be poisoned until the end of its next turn. If the test drake ends this move inside an object, it takes 5 (1d10) force damage and is shunted to the nearest unoccupied space.");
    expect(e.activity).toEqual({ removeDamageParts: true, damageParts: [] });
    const [self] = e.additionalActivities;
    expect(self.init).toMatchObject({ name: "Ends Inside", type: "damage" });
    expect(self.init?.id).toHaveLength(16);
    expect(self.build).toMatchObject({
      damageParts: [{ number: 1, denomination: 10, types: ["force"] }],
      targetOverride: { affects: { type: "self" } },
      rangeOverride: { units: "self" },
    });
  });

  it("also reads ending a turn in another creature's space", () => {
    const e = feature(EndsInsideDamage, "Rush", "If the test mage ends its turn in another creature's space, the test mage takes 5 (1d10) force damage and is pushed into the nearest unoccupied space.");
    expect(e.additionalActivities).toHaveLength(1);
  });

  it("leaves a move with no self damage to the parser", () => {
    const e = feature(EndsInsideDamage, "Shadow Slip", "When a creature attacks the test king, he becomes shadow and takes half damage.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });

  it("reads the AC a reaction can increase", () => {
    const e = feature(Parry, "Avoidant Translation (2/Day)", "When the test professor is hit by an attack roll, it can increase its AC by 3 against that attack. It can then teleport up to 30 feet.");
    expect(e.benefit?.changes).toMatchObject([{ key: "system.attributes.ac.bonus", value: "3" }]);
  });

  it("takes a target count from \"up to two creatures\"", () => {
    const e = feature(UpToTargets, "Lightning Flourish", "The test mage sends lightning at up to two creatures it can see within 60 feet of itself. Each target must make a DC 15 Dexterity saving throw.");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "2", rangeValue: 60 });
  });

  it("deals the lash's second damage to another creature near the target", () => {
    const e = feature(ExponentialLash, "Exponential Lash", "Ranged Spell Attack: +4 to hit, range 40 ft. Hit: 4 (1d4 + 2) psychic damage, and the test mage can cause one creature it can see within 20 feet of the target to take 7 (2d4 + 2) psychic damage.");
    expect(e.activity).toEqual({ removeDamageParts: true });
    const [second] = e.additionalActivities;
    expect(second.init?.id).toHaveLength(16);
    expect(second.build).toMatchObject({
      damageParts: [{ number: 2, denomination: 4, bonus: "2", types: ["psychic"] }],
      rangeOverride: { units: "spec", special: "Within 20 feet of the target" },
    });
  });

  it("poisons for a minute and rolls the burst's damage on the target's turns", () => {
    const e = feature(WitherBurst, "Wither Burst", "A creature near the test mage rolls a DC 11 Constitution saving throw; on a failure it is poisoned for 1 minute. Each poisoned creature takes 2 (1d4) poison damage at the start of each of its turns.");
    expect(e.split?.initial).toEqual([]);
    expect(e.additionalActivities[0].build?.activationOverride?.type).toBe("turnStart");
    expect(e.effects).toMatchObject([{ name: "Wither Burst: Poisoned", statuses: ["Poisoned"], activityTypesMatch: ["save"], options: { durationSeconds: 60 } }]);
  });

  it("bestows the talisman's temporary hit points and initiative dice by touch", () => {
    const e = feature(VerdantTalisman, "Verdant Talisman", "At the end of a 10-minute ritual, the test mage touches one willing creature, which gains 10 temporary hit points and can add 1d6 to its initiative rolls. These benefits last for 1 hour.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ activationType: "minute", activationValue: 10, rangeType: "touch", targetCount: "1" });
    expect(e.effects).toMatchObject([{ options: { durationSeconds: 3600 }, changes: [{ key: "system.attributes.init.bonus", value: "1d6" }] }]);
  });

  it("adds a d4 to one ability check within 10 minutes", () => {
    const e = feature(CounselOfThePast, "Counsel of the Past (2/Day)", "The test statue touches one creature.");
    expect(e.effects).toMatchObject([{ options: { durationSeconds: 600 }, daeSpecialDurations: ["isCheck", "isSkill"], changes: [{ key: "system.rolls.ability.check.bonus", value: "1d4" }] }]);
  });

  it("marks a spellcaster failing the save for an hour", () => {
    const e = feature(MageTracker, "Mage Tracker (Sentry Form Only)", "Each spellcaster within 120 feet must succeed on a DC 14 Wisdom saving throw or be marked by the test hunter for 1 hour.");
    expect(e.effects).toMatchObject([{ name: "Mage Tracker: Marked", activityTypesMatch: ["save"], options: { durationSeconds: 3600 } }]);
  });

  it("restrains up to six chosen creatures with damage on their turns", () => {
    const e = feature(WeightOfHistory, "Weight of History (Recharge 5-6)", "The test professor slows up to six creatures of its choice within 30 feet, which roll a DC 12 Wisdom saving throw or are restrained for 1 minute. At the start of each of its turns, the target takes 3 (1d6) force damage.");
    expect(e.split?.initial).toEqual([]);
    expect(e.activity).toMatchObject({ targetCount: "6", targetChoice: true, noTemplate: true, rangeValue: 30 });
    expect(e.effects).toMatchObject([{ statuses: ["Restrained"], activityTypesMatch: ["save"], options: { durationSeconds: 60 } }]);
  });

  it("restrains an engulfed creature on the failed save", () => {
    const e = feature(SwampClaw, "Swamp Claw", "Hit: 8 (1d6 + 5) slashing damage. The target must succeed on a DC 15 Strength saving throw or become engulfed by the test bog.");
    expect(e.effects).toMatchObject([{ name: "Swamp Claw: Engulfed", statuses: ["Restrained"], activityTypesMatch: ["save"] }]);
  });

  it("offers the expanded and contracted forms", () => {
    const e = feature(Dilation, "Dilation (Recharge 5-6)", "The test professor alters its form. Expand. It becomes Large and has advantage on attack rolls and on Strength checks and saves. Contract. It becomes Small. Its walking speed increases to 60 feet, and attack rolls against it have disadvantage.");
    expect(e.effects.map((effect) => effect.name)).toEqual(["Dilation: Expand", "Dilation: Contract"]);
    expect(e.activity).toMatchObject({ data: { midiProperties: { chooseEffects: true } } });
    expect(e.effects[0].changes).toContainEqual(expect.objectContaining({ key: "system.traits.size", value: "lg" }));
    expect(e.effects[1].changes).toContainEqual(expect.objectContaining({ key: "system.attributes.movement.walk", value: "60" }));
    expect(e.effects[1].ac5eChanges).toMatchObject([{ key: "flags.automated-conditions-5e.grants.attack.disadvantage" }]);
  });

  it("grows the fractal to Medium and shrinks it to Tiny", () => {
    const grow = feature(Augment, "Augment", "The test fractal grows.");
    const shrink = feature(Diminish, "Diminish", "The test fractal shrinks.");
    expect(grow.effects[0].changes).toContainEqual(expect.objectContaining({ key: "system.traits.size", value: "med" }));
    expect(shrink.effects[0].changes).toContainEqual(expect.objectContaining({ key: "system.traits.size", value: "tiny" }));
  });

  it("weakens a creature's Strength rolls until the dragon's next turn", () => {
    const e = feature(DiminutionBreath, "Diminution Breath (Recharge 5-6)", "On a failed save, a creature takes 45 (13d6) force damage and is weakened until the start of the test dragon's next turn.");
    expect(e.effects[0]).toMatchObject({ activityTypesMatch: ["save"], options: { expiry: "sourceStart" } });
    expect(e.effects[0].changes?.map((change) => change.key)).toEqual([
      "system.abilities.str.attack.roll.mode", "system.abilities.str.check.roll.mode", "system.abilities.str.save.roll.mode",
    ]);
  });

  it("adds the Wisdom modifier to AC for a minute in the vociferous form", () => {
    const e = feature(VociferousForm, "Vociferous Form (1/Day)", "The test mage transforms for 1 minute.");
    expect(e.activity).toEqual({ targetType: "self", noTemplate: true });
    expect(e.effects[0]).toMatchObject({
      options: { durationSeconds: 60 },
      changes: [{ key: "system.attributes.ac.bonus", value: "@abilities.wis.mod" }],
      ac5eChanges: [{ key: "flags.automated-conditions-5e.attack.advantage" }],
    });
  });

  it("frightens with halved speed and no reactions", () => {
    const e = feature(Demotivate, "Demotivate (2/Day)", "The target must succeed on a DC 13 Wisdom saving throw or become frightened of the test mage for 1 minute.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects[0]).toMatchObject({
      statuses: ["Frightened"],
      options: { durationSeconds: 60 },
      changes: [{ key: "system.attributes.movement.multiplier", value: "0.5" }],
      midiChanges: [{ key: "flags.midi-qol.noReaction" }],
    });
  });
});

describe("Fizban's Treasury of Dragons monster enrichers", () => {
  it("weakens Strength checks and saves until the end of the target's next turn", () => {
    const e = feature(DesiccatingBreath, "Desiccating Breath (Recharge 5-6)", "On a failed save, a creature takes 7 (2d6) necrotic damage and is weakened until the end of its next turn.");
    expect(e.effects[0]).toMatchObject({ name: "Desiccating Breath: Weakened", activityTypesMatch: ["save"], options: { expiry: "targetEnd" } });
    expect(e.effects[0].changes?.map((change) => change.key)).toEqual(["system.abilities.str.check.roll.mode", "system.abilities.str.save.roll.mode"]);
  });

  it("subtracts the breath's die from attack rolls and ability checks", () => {
    const e = feature(DisorientingBreath, "Disorienting Breath (Recharge 5-6)", "On a failed save, the creature takes 7 (2d6) psychic damage, and until the end of its next turn it must roll a d10 and reduce the total by the number rolled.");
    expect(e.effects[0]).toMatchObject({ activityTypesMatch: ["save"], options: { expiry: "targetEnd" } });
    expect(e.effects[0].changes?.map((change) => change.value)).toEqual(["-1d10", "-1d10", "-1d10", "-1d10", "-1d10"]);
    expect(e.effects[0].changes?.at(-1)?.key).toBe("system.rolls.ability.check.bonus");
  });

  it("aims one roll at each spear's chosen creature", () => {
    const e = feature(ArcaneSpear, "Arcane Spear (Costs 3 Actions)", "The test wyrm creates three spears of light. Each spear hits a creature of its choice within 90 feet of it, dealing 5 (1d6 + 2) force damage.");
    expect(e.activity).toMatchObject({ targetCount: "3", targetChoice: true, rangeValue: 90 });
  });

  it("reads a reaction granting a bonus to its AC", () => {
    const e = feature(Parry, "Magic Shield (3/Day)", "When the test mage is hit, it raises a barrier, granting it a +4 bonus to its AC against that attack.");
    expect(e.benefit?.changes).toMatchObject([{ key: "system.attributes.ac.bonus", value: "4" }]);
  });

  it("charms, incapacitates and stops a creature failing the mist's save", () => {
    const e = feature(CalmingMist, "Calming Mist (Recharge 5-6)", "Each creature in the gas must succeed on a DC 10 Charisma saving throw or be charmed by the test construct for 1 minute.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects[0]).toMatchObject({ statuses: ["Charmed", "Incapacitated"], options: { durationSeconds: 60 }, changes: [{ key: "system.attributes.movement.multiplier", value: "0" }] });
  });

  it("poisons for a minute with no reactions", () => {
    const e = feature(TorporSpores, "Torpor Spores (Recharge 5-6)", "Each creature nearby rolls a DC 12 Constitution saving throw or is poisoned for 1 minute.");
    expect(e.effects[0]).toMatchObject({ statuses: ["Poisoned"], options: { durationSeconds: 60 }, midiChanges: [{ key: "flags.midi-qol.noReaction" }] });
  });

  it("restrains a creature the pinion pins", () => {
    const e = feature(Pinion, "Pinion", "Hit: 9 (2d6 + 2) piercing damage. A small target is pinned beneath the test golem's wing and restrained.");
    expect(e.effects).toMatchObject([{ statuses: ["Restrained"], activityTypesMatch: ["attack"] }]);
  });

  it("bursts in a small radius after a teleport of its own", () => {
    const e = feature(LightningBurst, "Lightning Burst (Lightning Form Only)", "Crackling, it teleports to an unoccupied space it can see within 20 feet. Sparks leap at whoever stands within 10 feet of the animated breath after it teleports: 2 (1d4) lightning damage.");
    expect(e.activity).toMatchObject({ rangeSelf: true, data: { target: { template: { type: "radius", size: "10" } } } });
    const [teleport] = e.additionalActivities;
    expect(teleport.init).toMatchObject({ type: "teleport" });
    expect(teleport.init?.id).toHaveLength(16);
    expect(teleport.build?.rangeOverride).toMatchObject({ value: "20" });
    expect(teleport.build?.activationOverride).toMatchObject({ type: "special" });
  });

  it("reads the burst size when the text says \"with\" for \"within\"", () => {
    const e = feature(LightningBurst, "Lightning Burst (Lightning Form Only)", "It teleports to an unoccupied space it can see within 20 feet. Anyone with 10 feet of the animated breath after it teleports: 2 (1d4) lightning damage.");
    expect(e.activity).toMatchObject({ data: { target: { template: { size: "10" } } } });
    expect(e.additionalActivities).toHaveLength(1);
  });

  it("makes the mythic action the temporary hit points and the lightning a retaliation roll", () => {
    const e = feature(ArmorOfStorms, "Armor of Storms (Costs 2 Actions)", "Sparks surround the test turtle, and it gains 20 temporary hit points until the start of its next turn. Until they are gone, a creature that hits it with a melee attack takes 9 (2d8) lightning damage.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ removeDamageParts: true, targetSelf: true });
    const [retaliation] = e.additionalActivities;
    expect(retaliation.init?.id).toHaveLength(16);
    expect(retaliation.build?.damageParts).toMatchObject([{ number: 2, denomination: 8, types: ["lightning"] }]);
  });

  it("gives the flames the listed damage types to choose from", () => {
    const e = feature(ChromaticFlames, "Chromatic Flames (Recharge 5-6)", "Each creature takes 13 (2d12) damage of a type of the test dragon's choosing: cold, fire, or thunder.");
    expect(e.activity?.damageParts).toMatchObject([{ number: 2, denomination: 12, types: ["cold", "fire", "thunder"] }]);
  });

  it("moves the aura's touch damage off its turn-start save", () => {
    const e = makeEnricherData(PutridAura, {
      name: "Putrid Aura (Acid and Poison Forms Only)",
      actions: null,
      ddbParser: {
        strippedHtml: "Rot hangs around the test breath: a creature that starts its turn within 5 feet of it must succeed on a DC 11 Constitution saving throw or be poisoned. Anyone who touches the animated breath or hits it with a melee attack takes 2 (1d4) acid damage.",
        actionData: { damageParts: [] },
      },
    });
    e.document = { system: { activities: {} }, effects: [] };
    expect(e.activity).toMatchObject({ removeDamageParts: true });
    const touch = e.additionalActivities.find((activity) => activity.init?.name === "Touch Damage");
    expect(touch?.init?.id).toHaveLength(16);
    expect(touch?.build?.damageParts).toMatchObject([{ number: 1, denomination: 4, types: ["acid"] }]);
    expect(touch?.build?.rangeOverride).toMatchObject({ units: "any" });
  });

  it("makes possessing the object a utility and the bearer's benefits an effect", () => {
    const e = feature(InhabitObject, "Inhabit Object", "The test shard possesses an object it can see within 20 feet of it. A creature carrying it gains these benefits: Each of the creature's attacks deals an extra 1d4 force damage on a hit.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ removeDamageParts: true, targetType: "object", rangeValue: 20 });
    expect(e.effects[0].changes).toContainEqual(expect.objectContaining({ key: "system.rolls.damage.mwak.bonus", value: "1d4[force]" }));
    expect(e.effects[0].changes).toContainEqual(expect.objectContaining({ key: "system.traits.dr.value", value: "psychic" }));
    expect(e.effects[0].activityMatch).toBe("Bearer's Benefits");
    const [bearer] = e.additionalActivities;
    expect(bearer.init).toMatchObject({ name: "Bearer's Benefits", type: "utility" });
    expect(bearer.init?.id).toHaveLength(16);
    expect(bearer.build?.targetOverride).toMatchObject({ affects: { type: "creature" } });
    expect(bearer.overrides?.noeffect).toBe(false);
  });
});

describe("Call of the Netherdeep and Monsters of the Multiverse monster enrichers", () => {
  it("makes a conjured spectral weapon a flat melee spell attack, and its later attacks free", () => {
    const e = feature(SpectralDagger, "Spectral Dagger (Recharges after a Short or Long Rest)", "The test mage conjures a ghostly blade within 30 feet of a spot. It can make a melee spell attack (+6 to hit against one creature within 5 feet of the blade. On a hit, the target takes 7 (1d8 + 3) force damage. Later, as a bonus action, it can move the blade and attack again.");
    expect(e.type).toBe("attack");
    expect(e.activity).toMatchObject({ flatAttack: "6", removeDamageParts: true, rangeValue: 30, data: { attack: { ability: "", type: { value: "melee", classification: "spell" } } } });
    expect(e.activity?.damageParts).toMatchObject([{ number: 1, denomination: 8, bonus: "3", types: ["force"] }]);
    const [later] = e.additionalActivities;
    expect(later.init).toMatchObject({ type: "attack" });
    expect(later.init?.id).toHaveLength(16);
    expect(later.build?.attackOverride).toMatchObject({ bonus: "6", flat: true, type: { classification: "spell" } });
    expect(later.build?.generateConsumption).toBe(false);
    expect(later.build?.rangeOverride).toMatchObject({ units: "any" });
  });

  it("leaves a cult sidebar a description-only utility", () => {
    const e = feature(CultBenefits, "Cultists of the Test Lord", "Cultists can gain this trait. Burst. When it dies, each creature within 10 feet of it takes 5 fire damage.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ activationType: "special", removeDamageParts: true, noTemplate: true, noeffect: true, rangeSelf: true, overrideTarget: true, data: { target: { affects: { type: "" } } } });
    expect(e.clearAutoEffects).toBe(true);
  });

  it("reads \"one or two creatures\" as a choice of up to two targets", () => {
    const e = feature(UpToTargets, "Test Rot", "The test fiend targets one or two creatures that it can see within 40 feet of it. Each target must succeed on a DC 12 Wisdom saving throw or take 9 (2d8) necrotic damage.");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "2", rangeValue: 40 });
  });

  it("reads an AC bonus given to another creature", () => {
    const e = feature(Protection, "Protective Shield (3/Day)", "When the test mage or an ally within 10 feet of it is hit by an attack roll, the mage gives the target a +3 bonus to its AC until the start of the mage's next turn.");
    expect(e.effects).toMatchObject([{ changes: [{ key: "system.attributes.ac.bonus", value: "3" }], options: { expiry: "sourceStart" } }]);
  });

  it("turns its legendary veil into invisibility until the end of its next turn", () => {
    const e = feature(MoonWeaversVeil, "Moon Weaver's Veil (Costs 2 Actions)", "The test hero becomes invisible until the end of his next turn, along with his gear.");
    expect(e.activity).toMatchObject({ targetSelf: true });
    expect(e.effects).toMatchObject([{ statuses: ["Invisible"], options: { expiry: "targetEnd" } }]);
  });

  it("places the flare's damage in a radius on its target", () => {
    const e = feature(AlyxianFlare, "Flare (Costs 2 Actions)", "The test hero picks one creature within 30 feet. A burst deals 7 (2d6) radiant damage to it and creatures within 15 feet of it.");
    expect(e.activity).toMatchObject({ overrideTemplate: true, data: { target: { template: { type: "radius", size: "15" }, affects: { count: "" } } } });
  });

  it("adds disadvantage on attacks to the sorrow's slowed, reactionless effect", () => {
    const e = feature(VirulentSorrow, "Virulent Sorrow", "When the test swarm takes damage, each creature within 5 feet of it must make a DC 11 Wisdom saving throw. On a failure it has disadvantage on its attack rolls, it can't take reactions, and its speed is halved until the end of its next turn.");
    expect(e.clearAutoEffects).toBe(true);
    const [effect] = e.effects;
    expect(effect).toMatchObject({ activityTypesMatch: ["save"], options: { expiry: "targetEnd" } });
    expect(effect.changes?.map((change) => change.key)).toEqual(["system.rolls.attack.mode", "system.attributes.movement.multiplier"]);
    expect(effect.midiChanges).toHaveLength(1);
    expect(effect.ac5eChanges).toHaveLength(1);
  });

  it("keeps the crossbow's riders off its hit and gives each its own damage and condition", () => {
    const e = feature(BrassCrossbow, "Brass Crossbow", "Hit: 9 (2d6 + 2) force damage, plus a rider the orthon picks. Blindness. The target takes 3 (1d6) radiant damage. Then it and anyone within 10 feet of it save (DC 12 Dexterity) or stay blinded until the end of the orthon's next turn. Entanglement. Webs leave the target restrained for 1 hour unless it passes a DC 12 Dexterity save. Paralysis. The target takes 7 (2d6) lightning damage, and a failed DC 12 Constitution save leaves it paralyzed for 1 minute.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true });
    expect(e.effects).toMatchObject([
      { name: "Status: Blinded", activityMatch: "Blindness", options: { expiry: "sourceEnd" } },
      { statuses: ["Restrained"], activityMatch: "Entanglement", options: { durationSeconds: 3600 } },
      { statuses: ["Paralyzed"], activityMatch: "Paralysis", options: { durationSeconds: 60 } },
    ]);
    const [blindness] = e.additionalActivities;
    expect(blindness.init).toMatchObject({ name: "Blindness Damage", type: "damage" });
    expect(blindness.init?.id).toHaveLength(16);
    expect(blindness.build?.damageParts).toMatchObject([{ number: 1, denomination: 6, types: ["radiant"] }]);
    expect(blindness.build?.targetOverride).toMatchObject({ affects: { type: "creature", count: "1" }, template: { type: "" } });
  });

  it("moves the blindness damage off the area save and keeps the paralysis damage whatever the save", async () => {
    const e = feature(BrassCrossbow, "Brass Crossbow", "Hit: 9 (2d6 + 2) force damage, plus a rider the orthon picks. Blindness. The target takes 3 (1d6) radiant damage. Then it and anyone within 10 feet of it save (DC 12 Dexterity) or stay blinded until the end of the orthon's next turn. Paralysis. The target takes 7 (2d6) lightning damage, and a failed DC 12 Constitution save leaves it paralyzed for 1 minute.");
    e.document = {
      system: {
        activities: {
          blind: { type: "save", name: "Blindness", damage: { onSave: "half", parts: [{ number: 1 }] } },
          para: { type: "save", name: "Paralysis", damage: { onSave: "half", parts: [{ number: 2 }] } },
        },
      },
      effects: [],
    };
    await e.cleanup();
    expect(e.document.system.activities.blind.damage.parts).toEqual([]);
    expect(e.document.system.activities.para.damage).toMatchObject({ onSave: "full", parts: [{ number: 2 }] });
  });

  it("gives the explosion its listed damage types to choose from", () => {
    const e = feature(SculptedExplosion, "Sculpted Explosion (Recharge 4-6)", "The test mage releases a burst of a particular damage type: acid, fire, or poison. Each creature in a 10-foot-radius sphere takes 13 (3d8) damage of the chosen type on a failed save.");
    expect(e.activity?.damageParts).toMatchObject([{ number: 3, denomination: 8, types: ["acid", "fire", "poison"] }]);
  });

  it("aims the filament's save at the one grappled creature", () => {
    const e = feature(RetractFilament, "Retract Filament", "One creature grappled by the test fisher's filament makes a DC 11 Strength saving throw or is pulled within 5 feet of it.");
    expect(e.activity).toMatchObject({ noTemplate: true, targetType: "creature", targetCount: "1", rangeType: "spec", rangeValue: null, rangeSpecial: "The creature grappled by the filament" });
  });
});

describe("Radiant Citadel and Spelljammer monster enrichers", () => {
  it("makes the cloak invisibility for its minute, ended by an attack roll", () => {
    const e = feature(CloakOfTheMountain, "Cloak of the Mountain (Recharge 4-6)", "The test sprite turns invisible, gear and all, for 1 minute or until it makes an attack roll.");
    expect(e.activity).toMatchObject({ targetSelf: true });
    expect(e.effects).toMatchObject([{ statuses: ["Invisible"], options: { durationSeconds: 60 }, daeSpecialDurations: ["1Attack"] }]);
  });

  it("gives the melody its target count at telepathy range", () => {
    const e = feature(OtherworldlyMelody, "Otherworldly Melody (Recharge 5-6)", "A tune reaches up to three creatures it can see within range of its telepathy, and each makes a DC 12 Wisdom saving throw.");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "3", rangeType: "spec", rangeSpecial: "Within range of its telepathy" });
  });

  it("poisons and blocks healing without the later exhaustion", () => {
    const e = feature(PlagueWinds, "Plague Winds (Fiend Form Only; Recharge 5-6)", "A sickly gust fills a 30-foot line. Each creature there must succeed on a DC 11 Constitution saving throw or take 13 (2d12) cold damage and become poisoned. Poisoned so, it can't regain hit points and risks exhaustion each hour.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ name: "Plague Winds: Poisoned", statuses: ["Poisoned"], activityTypesMatch: ["save"], options: { description: expect.stringContaining("only while the creature is in direct sunlight") }, changes: [{ key: "system.traits.di.value", value: "healing" }] }]);
  });

  it("aims the wrap at one creature, not an area", () => {
    const e = feature(Wrap, "Wrap", "The test shrub wraps a willing creature within 5 feet of it, which is grappled.");
    expect(e.activity).toMatchObject({ primaryOnly: true, noTemplate: true, targetType: "creature", targetCount: "1" });
  });

  it("aims the web at one ship", () => {
    const e = feature(SnareShip, "Snare Ship (1/Day)", "The test spider webs a ship it can see within 90 feet of it.");
    expect(e.activity).toMatchObject({ noTemplate: true, targetType: "object", targetCount: "1" });
  });

  it("links to one helm", () => {
    const e = feature(SpelljammingHelmInterface, "Spelljamming Helm Interface", "The test horror attunes to a spelljamming helm it touches.");
    expect(e.activity).toMatchObject({ activationType: "action", noTemplate: true, targetType: "object", targetCount: "1" });
  });

  it("holds a concentration invisibility that ends on an attack or spell", () => {
    const e = makeEnricherData(InvisibilityCloak, {
      name: "Invisibility Cloak (3/Day)",
      ddbParser: { strippedHtml: "The test lancer turns invisible until it attacks or casts a spell, or its concentration ends." },
    });
    expect(e.activity).toMatchObject({ targetType: "self", rangeSelf: true, data: { duration: { units: "spec", concentration: true } } });
    expect(e.effects).toEqual([{ name: "Invisibility", statuses: ["Invisible"], daeStackable: "noneName", daeSpecialDurations: ["1Attack", "1Spell"] }]);
  });

  it("reads a width-first line", () => {
    const e = feature(RadiantBeam, "Radiant Beam (3/Day)", "Light leaves the test elf's hand in a 10-foot-wide, 40-foot-long line. Each creature there makes a DC 12 Constitution saving throw.");
    expect(e.activity).toMatchObject({ rangeSelf: true, overrideTemplate: true, data: { target: { template: { type: "line", size: "40", width: "10" }, affects: { type: "creature", count: "" } } } });
  });
});

describe("Dragonlance and Tyranny of Dragons monster enrichers", () => {
  afterEach(() => setDnd5e61Features(false));

  it("makes a standing rule ignoring resistance to the named damage", () => {
    setDnd5e61Features(true);
    const e = makeEnricherData(ToxicMastery, {
      name: "Toxic Mastery",
      ddbParser: { strippedHtml: "The test mage ignores a creature's resistance to acid damage." },
    });
    expect(e.effects).toMatchObject([{ name: "Toxic Mastery", options: { transfer: true }, changes: [{ type: "dnd5e.damage.ignore.resistance", value: "acid" }] }]);
    expect(e.effects[0].changes).toHaveLength(1);
    expect(e.effects[0].changes?.[0].conditions).toBeUndefined();
  });

  it("builds no damage rule before dnd5e 6.1", () => {
    const e = makeEnricherData(ToxicMastery, {
      name: "Toxic Mastery",
      ddbParser: { strippedHtml: "The test mage ignores a creature's resistance to acid damage." },
    });
    expect(e.effects).toEqual([]);
  });

  it("enlarges the irda with Strength and Dexterity save advantage", () => {
    const e = feature(SeekerAugmentPhysicality, "Augment Physicality (1/Day)", "For 1 minute the test irda is Large and rolls its Strength and Dexterity saving throws with advantage.");
    expect(e.activity).toMatchObject({ targetSelf: true, noTemplate: true });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Augment Physicality", options: { durationSeconds: 60 }, ac5eChanges: [], midiChanges: [] });
    expect(effect.changes?.map((change) => change.key)).toEqual(["system.traits.size", "system.abilities.str.save.roll.mode", "system.abilities.dex.save.roll.mode"]);
    expect(effect.options?.description).not.toContain("Disadvantage");
  });

  it("gives attackers Disadvantage against the veil keeper's augmentation", () => {
    const e = feature(VeilKeeperAugmentPhysicality, "Augment Physicality (1/Day)", "For 1 minute the test irda is Large, rolls its Strength and Dexterity saving throws with advantage, and attack rolls against the test irda have disadvantage.");
    expect(e.effects[0].ac5eChanges).toMatchObject([{ key: "flags.automated-conditions-5e.grants.attack.disadvantage" }]);
    expect(e.effects[0].midiChanges).toMatchObject([{ key: "flags.midi-qol.grants.disadvantage.attack.all" }]);
    expect(e.effects[0].options?.description).toContain("Attack rolls against it have Disadvantage");
  });

  it("teleports and turns invisible until the start of its next turn", () => {
    const e = feature(VeilWalk, "Veil Walk (Recharge 4-6)", "The test irda turns invisible and teleports to an unoccupied space it can see within 20 feet of itself, staying invisible until the start of its next turn or until it makes an attack roll.");
    expect(e.type).toBe("teleport");
    expect(e.activity).toMatchObject({ data: { range: { value: "20", units: "ft" } } });
    expect(e.effects).toMatchObject([{ name: "Veil Walk: Invisible", statuses: ["Invisible"], activityTypesMatch: ["teleport"], options: { expiry: "targetStart" }, daeSpecialDurations: ["1Attack"] }]);
  });

  it("wraps one creature in half cover until the start of the veil keeper's next turn", () => {
    const e = feature(ObscuringMist, "Obscuring Mist", "If a creature the test irda can see within 30 feet is targeted by an attack, mist gives it half cover until the start of the test irda's next turn.");
    expect(e.activity).toMatchObject({ noTemplate: true, targetType: "creature", targetCount: "1" });
    expect(e.effects).toMatchObject([{ statuses: ["coverHalf"], options: { expiry: "sourceStart" } }]);
  });

  it("engulfs a target that fails the save", () => {
    const e = feature(EngulfingNightmare, "Engulfing Nightmare", "A creature that fails a DC 12 Wisdom saving throw is engulfed: restrained and blinded, it suffers 3 (1d6) psychic damage at the start of each of the test horror's turns. Each engulfed creature escapes at the start of its turn on a DC 14 Wisdom saving throw success.");
    expect(e.additionalActivities).toMatchObject([
      { init: { name: "Ongoing Damage", id: "ddbOngoingDmg001", type: "damage" }, build: { damageParts: [{ number: 1, denomination: 6, types: ["psychic"] }], activationOverride: { type: "turnStart" } } },
      { init: { name: "Escape Save", id: "ddbEngulfEscape1", type: "save" }, build: { saveOverride: { ability: ["wis"], dc: { formula: "14" } }, activationOverride: { type: "turnStart" } } },
    ]);
    expect(e.effects).toMatchObject([{ statuses: ["Restrained", "Blinded"], activityTypesMatch: ["save"], activityIdsExclude: ["ddbEngulfEscape1"] }]);
  });

  it("restrains with no save up front and saves at the end of the target's turns", () => {
    const e = feature(HellishChains, "Hellish Chains (Costs 3 Actions)", "Chains bind one creature within 30 feet of the test mage, leaving it restrained. Bound so, it suffers 7 (2d6) fire damage at the start of each of its turns. When each of its turns ends, a DC 13 Strength saving throw frees it.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "1", noTemplate: true });
    expect(e.additionalActivities.map((activity) => activity.init?.name)).toEqual(["Ongoing Damage", "End of Turn Save"]);
    expect(e.additionalActivities[0].build).toMatchObject({ activationOverride: { type: "turnStart" } });
    expect(e.additionalActivities[1].build).toMatchObject({ saveOverride: { ability: ["str"], dc: { formula: "13" } }, activationOverride: { type: "turnEnd" } });
    expect(e.effects).toMatchObject([{ name: "Hellish Chains: Restrained", statuses: ["Restrained"], activityTypesMatch: ["utility"] }]);
    expect(e.effects[0].activityIdsExclude).toBeUndefined();
  });

  it("sets the target alight on a special trigger", () => {
    const e = feature(IgniteEnemy, "Ignite Enemy", "If the test mage deals fire damage to a creature, it catches fire. At the start of each of its turns, the burning target takes 3 (1d6) fire damage.");
    expect(e.activity).toMatchObject({ activationType: "special", rangeType: "any", targetType: "creature", targetCount: "1" });
    expect(e.additionalActivities[0].build).toMatchObject({ activationOverride: { type: "turnStart" } });
    expect(e.effects).toMatchObject([{ name: "Ignite Enemy: On Fire", activityTypesMatch: ["utility"], options: { expiry: null, durationSeconds: null, description: expect.stringContaining("put the fire out") } }]);
    expect(e.effects[0].statuses).toBeUndefined();
  });
});

describe("Golden Vault, Thieves' Gallery and Book of Many Things monster enrichers", () => {
  it("curses on the failed save and rolls the curse damage on each failed d20 roll", () => {
    const e = feature(DestinyCurse, "Destiny Curse (Costs 2 Actions)", "The test hag hexes one creature it sees within 60 feet (DC 13 Wisdom saving throw). For 1 minute a hexed creature suffers disadvantage on ability checks, attack rolls, and saving throws. The hex stings it for 4 (1d8) force damage the first time each turn it fails one of those d20 rolls.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Curse Damage", id: "ddbDestinyDmg001", type: "damage" }, build: { damageParts: [{ number: 1, denomination: 8, types: ["force"] }], activationOverride: { type: "special" } } }]);
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Destiny Curse: Cursed", statuses: ["Cursed"], activityTypesMatch: ["save"], options: { durationSeconds: 60 } });
    expect(effect.changes).toHaveLength(13);
  });

  it("leaves a curse with no listed penalties to the parser", () => {
    const e = feature(DestinyCurse, "Destiny Curse", "A creature within 60 feet of the test hag makes a DC 13 Wisdom saving throw, taking 4 (1d8) force damage on a failure.");
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });

  it("keeps the parser's poisoned effect beside the vapor's turn-start damage", () => {
    const e = feature(BrimstoneVapor, "Brimstone Vapor (Recharge 5-6)", "Each creature in a 15-foot cone makes a DC 14 Constitution saving throw or is poisoned for 1 minute. While poisoned this way, it takes 9 (2d8) fire damage at the start of each of its turns.");
    expect(e.clearAutoEffects).toBe(false);
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Ongoing Damage", type: "damage" }, build: { damageParts: [{ number: 2, denomination: 8, types: ["fire"] }], activationOverride: { type: "turnStart" } } }]);
  });

  it("gives attackers Disadvantage and itself save Advantage until its next turn", () => {
    const e = feature(SquirmingDodge, "Squirming Dodge", "Until its next turn starts, an attack roll made against the test ooze has disadvantage, and the test ooze makes saving throws with advantage.");
    expect(e.activity).toMatchObject({ targetSelf: true, noTemplate: true });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ options: { expiry: "targetStart" }, ac5eChanges: [{ key: "flags.automated-conditions-5e.grants.attack.disadvantage" }], midiChanges: [{ key: "flags.midi-qol.grants.disadvantage.attack.all" }] });
    expect(effect.changes).toHaveLength(6);
  });

  it("shields one creature with half cover, fear immunity and weapon attack Advantage", () => {
    const e = feature(EmpoweringAegis, "Empowering Aegis (Recharge 5-6)", "Until the test knight's next turn starts, one ally within 60 feet of it has half cover. That ally also counts as immune to the frightened condition, and it makes weapon attack rolls with advantage while guarded.");
    expect(e.activity).toMatchObject({ noTemplate: true, targetType: "creature", targetCount: "1" });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ statuses: ["coverHalf"], options: { expiry: "sourceStart" } });
    expect(effect.changes?.map((change) => change.key)).toEqual(["system.traits.ci.value", "system.rolls.attack.mwak.mode", "system.rolls.attack.rwak.mode"]);
  });

  it("ends the invisible teleport once it deals damage", () => {
    const e = feature(StepIntoNothing, "Step into Nothing (Recharge 5-6)", "The test knight has the invisible condition and teleports to an unoccupied space it can see within 20 feet of itself. It stays invisible until the start of its next turn or right after it deals damage.");
    expect(e.type).toBe("teleport");
    expect(e.effects).toMatchObject([{ name: "Step into Nothing: Invisible", statuses: ["Invisible"], daeSpecialDurations: ["DamageDealt"], options: { expiry: "targetStart", description: expect.stringContaining("deals damage") } }]);
  });

  it("rolls the immune target's extra damage apart from the hit and the save", async () => {
    const e = feature(FinalBlade, "Final Blade", "Hit: 9 (2d6 + 2) slashing damage plus 7 (2d6) force damage. On a 20 the target makes a DC 15 Constitution saving throw or dies. A target immune to that takes an extra 10 (3d6) force damage from the hit.");
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Immune Target Damage", id: "ddbFinalBladeX01", type: "damage" }, build: { damageParts: [{ number: 3, denomination: 6, types: ["force"] }] } }]);
    e.document = {
      system: {
        activities: {
          hit: { type: "attack", damage: { parts: [{ number: 2, denomination: 6 }, { number: 3, denomination: 6 }] } },
          save: { type: "save", activation: { type: "action", condition: "" }, damage: { onSave: "none", parts: [{ number: 3, denomination: 6 }] } },
        },
      },
      effects: [],
    };
    await e.cleanup();
    expect(e.document.system.activities.hit.damage.parts).toEqual([{ number: 2, denomination: 6 }]);
    expect(e.document.system.activities.save.damage.parts).toEqual([]);
    expect(e.document.system.activities.save.activation).toMatchObject({ type: "action", condition: expect.stringContaining("On a 20") });
  });

  it("splits the two weapon forms into their own attacks", async () => {
    const e = feature(Daggersword, "Daggersword", "Pick the current form:Longsword. Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) slashing damage, or 8 (1d10 + 3) slashing damage if used with two hands, plus 3 (1d6) radiant damage.Shortsword and Dagger. Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) piercing damage plus 3 (1d6) radiant damage.");
    expect(e.activity).toMatchObject({ name: "Longsword", primaryOnly: true, activationCondition: expect.stringContaining("longsword form") });
    const [twoHanded, extra] = e.additionalActivities;
    expect(twoHanded.init).toMatchObject({ name: "Longsword (Two-Handed)", id: "ddbDaggerswdLs02", type: "attack" });
    expect(twoHanded.build).toMatchObject({ attackOverride: { bonus: "6", flat: true }, targetOverride: { affects: { type: "creatureOrObject", count: "1" } }, activationOverride: { condition: expect.stringContaining("wielded with two hands") } });
    expect(extra.build?.activationOverride?.condition).toContain("shortsword and dagger form");
    expect(twoHanded.build?.damageParts).toMatchObject([{ number: 1, denomination: 10, bonus: "3", types: ["slashing"] }, { number: 1, denomination: 6, types: ["radiant"] }]);
    expect(extra.init).toMatchObject({ name: "Shortsword and Dagger", id: "ddbDaggerswdSd01", type: "attack" });
    expect(extra.build).toMatchObject({ attackOverride: { bonus: "6", flat: true }, rangeOverride: { value: "5", units: "ft" }, targetOverride: { affects: { type: "creatureOrObject", count: "1" } } });
    expect(extra.build?.damageParts).toHaveLength(2);
    e.document = { system: { activities: { a: { type: "attack", name: "Longsword", damage: { parts: [{ number: 1, denomination: 6, types: ["radiant"] }, { number: 1, denomination: 6, types: ["radiant"] }] } } } }, effects: [] };
    await e.cleanup();
    expect(e.document.system.activities.a.damage.parts).toHaveLength(1);
  });

  it("gives the hawk Advantage on its first melee attack after the teleport", () => {
    const e = feature(ShadowDash, "Shadow Dash", "In dim light the test owl teleports up to 20 feet to an unoccupied space it can see. The owl then has advantage on the first melee attack it makes before the end of the turn.");
    expect(e.type).toBe("teleport");
    expect(e.effects).toMatchObject([{ name: "Shadow Dash", activityTypesMatch: ["teleport"], daeSpecialDurations: ["1Attack:mwak", "1Attack:msak"], options: { expiry: "turnEnd", durationSeconds: null } }]);
    expect(e.effects[0].changes).toHaveLength(1);
    expect(e.effects[0].changes).toMatchObject([{ type: "dnd5e.advantage", key: "attack", conditions: JSON.stringify(ShadowDash.ChangeHelper.MELEE_ATTACK_FILTER) }]);
    expect(e.effects[0].ac5eChanges).toMatchObject([{ key: "flags.automated-conditions-5e.attack.advantage", value: "once; actionType.mwak || actionType.msak" }]);
  });

  it("aims the longsword flourish at one creature and the shortsword flourish around Xenk", () => {
    const e = feature(DaggerswordFlourish, "Daggersword Flourish", "Pick the current form:Longsword. The blade flies at a creature within 30 feet of the test duelist, which must make a DC 14 Dexterity saving throw. On a failure it takes 10 (3d6) piercing damage and is knocked prone.Shortsword and Dagger. Each creature of the duelist's choice within 10 feet of him must make a DC 14 Dexterity throw. On a failure it takes 7 (2d6) piercing damage and has disadvantage on attack rolls until the start of the duelist's next turn, and on a success half as much damage.");
    expect(e.activity).toMatchObject({ name: "Longsword", activationCondition: expect.stringContaining("longsword form"), targetType: "creature", targetCount: "1", rangeValue: 30, damageParts: [{ number: 3, denomination: 6 }], data: { damage: { onSave: "none" } } });
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Shortsword and Dagger", id: "ddbFlourishSd001", type: "save" });
    expect(extra.overrides).toMatchObject({ noeffect: false });
    expect(extra.build).toMatchObject({ onSave: "half", activationOverride: { condition: expect.stringContaining("shortsword and dagger form") } });
    expect(extra.build).toMatchObject({ saveOverride: { ability: ["dex"], dc: { formula: "14" } }, targetOverride: { template: { type: "radius", size: "10" } } });
    expect(e.effects).toMatchObject([
      { name: "Status: Prone", activityMatch: "Longsword" },
      { name: "Daggersword Flourish: Attack Disadvantage", activityMatch: "Shortsword and Dagger", options: { expiry: "sourceStart" } },
    ]);
  });
});

describe("Glory of the Giants and Shattered Obelisk monster enrichers", () => {
  it("offers the listed damage types for a damage type the monster picks", () => {
    const e = feature(ChosenDamageType, "Storm Call", "Every creature in a 20-foot sphere around the test giant makes a DC 15 Dexterity saving throw, suffering 20 (4d8 + 2) damage of a type of the giant's choosing: cold, fire, or thunder, or half on a success.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, damageParts: [{ number: 4, denomination: 8, bonus: "2", types: ["cold", "fire", "thunder"] }] });
  });

  it("reads types listed with the community that grants each", () => {
    const e = feature(ChosenDamageType, "Kin Strikes", "Its melee hits add 3 (1d6) damage of a type determined by its clan: cold (frost clan), or lightning (storm clan).");
    expect(e.activity?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 6, types: ["cold", "lightning"] });
    const textOrder = feature(ChosenDamageType, "Kin Strikes", "Its melee hits add 3 (1d6) damage of a type determined by its clan: thunder (sky clan), force (rock clan), or acid (bog clan).");
    expect(textOrder.activity?.damageParts?.[0].types).toEqual(["thunder", "force", "acid"]);
  });

  it("leaves damage with a printed type to the parser", () => {
    expect(feature(ChosenDamageType, "Storm Call", "Each creature takes 20 (4d8 + 2) cold damage.").activity).toBeNull();
  });

  it("reads a pair chosen by the named monster, and a trait naming the dice alone", () => {
    const hit = feature(ChosenDamageType, "Greatsword", "Melee Weapon Attack: +7 to hit, reach 5 ft., one target. Hit: 18 (4d6 + 4) slashing damage plus 13 (3d8) cold damage or fire damage (the test knight's choice).");
    expect(hit.activity).toMatchObject({ allowCritical: true, damageParts: [{ number: 3, denomination: 8, types: ["cold", "fire"] }] });
    const trait = feature(ChosenDamageType, "Coldfire Weapons", "When the test knight hits with any weapon, the weapon deals an extra 1d8 cold damage or fire damage (included in the attack), the test knight's choice.");
    expect(trait.activity).toMatchObject({
      allowCritical: true,
      activationCondition: "Included in the weapon attacks' damage; for reference only.",
      damageParts: [{ number: 1, denomination: 8, types: ["cold", "fire"] }],
    });
    expect(hit.activity).not.toHaveProperty("activationCondition");
  });

  it("reads a pair with the dice repeated after the or, and a hit with a named attack", () => {
    const trait = feature(ChosenDamageType, "Holy Fists", "Each time the test statue hits with a Slam attack, the blow deals an extra 2d8 necrotic damage or 2d8 radiant damage (included in the attack), the test statue's choice.");
    expect(trait.activity).toMatchObject({
      activationCondition: "Included in the weapon attacks' damage; for reference only.",
      damageParts: [{ number: 2, denomination: 8, types: ["necrotic", "radiant"] }],
    });
  });

  it("splits the chest cavity damage off the chosen-type breath", () => {
    const e = feature(ElementalBreath, "Elemental Breath (Recharge 5-6)", "In a 60-foot cone, creatures save (DC 18 Dexterity) against 27 (6d8) damage of a type of the colossus's choosing: acid or fire. Also, creatures inside the colossus's chest cavity take 13 (3d8) force damage.");
    expect(e.activity?.damageParts?.[0]).toMatchObject({ number: 6, types: ["acid", "fire"] });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Chest Cavity Damage", id: "ddbChestCavity01", type: "damage" }, build: { damageParts: [{ number: 3, denomination: 8, types: ["force"] }], activationOverride: { type: "special" } } }]);
  });

  it("gives the upheaval its own damage and the falling ice a later save", () => {
    const e = feature(GlacialUpheaval, "Glacial Upheaval (Recharge 5-6)", "Ice bursts up in a 20-foot-radius, 50-foot-high cylinder; creatures there make a DC 18 Dexterity saving throw. On a failed save, a creature takes 9 (2d8) bludgeoning damage plus 6 (1d12) cold damage and is thrown up. At the start of the test giant's next turn, ice drops nearby. Each creature in a 20-foot-radius, 50-foot-high cylinder there must succeed on a DC 18 Dexterity saving throw or take 4 (1d8) bludgeoning damage plus 4 (1d8) cold damage.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, damageParts: [{ number: 2, denomination: 8, types: ["bludgeoning"] }, { number: 1, denomination: 12, types: ["cold"] }] });
    const [fall] = e.additionalActivities;
    expect(fall.init).toMatchObject({ name: "Falling Ice", id: "ddbGlacialFall01", type: "save" });
    expect(fall.build).toMatchObject({ saveOverride: { ability: ["dex"], dc: { formula: "18" } }, onSave: "none", targetOverride: { template: { type: "cylinder", size: "20", height: "50" } }, activationOverride: { type: "special" } });
    expect(fall.build?.damageParts).toHaveLength(2);
  });

  it("deals the burst's damage save or not and stuns on the failed save", () => {
    const e = feature(ThunderousVortex, "Thunderous Vortex (Recharge 5-6)", "Creatures in a 40-foot-radius sphere must succeed on a DC 18 Strength saving throw or be dragged to its center. Then a burst of thunder erupts in a 20-foot-radius sphere centered on the same point. Each creature in that area takes 13 (2d12) thunder damage and must succeed on a DC 18 Constitution saving throw or have the stunned condition until the end of its next turn.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true });
    const [burst] = e.additionalActivities;
    expect(burst.init).toMatchObject({ name: "Thunder Burst", id: "ddbVortexBurst01", type: "save" });
    expect(burst.overrides).toMatchObject({ noeffect: false });
    expect(burst.build).toMatchObject({ onSave: "full", saveOverride: { ability: ["con"] }, targetOverride: { template: { type: "sphere", size: "20" } } });
    expect(e.effects).toMatchObject([{ statuses: ["Stunned"], activityMatch: "Thunder Burst", options: { expiry: "targetEnd" } }]);
  });

  it("keeps the eruption's damage off the maul's hit and names its trigger", async () => {
    const e = feature(HeatedMaul, "Heated Maul", "Hit: 12 (2d8 + 3) bludgeoning damage. Flames may burst from the maul, and the target must succeed on a DC 14 Dexterity saving throw or take 7 (2d6) fire damage.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true });
    e.document = { system: { activities: { save: { type: "save", activation: { type: "action", condition: "" } } } }, effects: [] };
    await e.cleanup();
    expect(e.document.system.activities.save.activation.condition).toContain("Once per turn");
  });

  it("moves the club's thunder burst to an area damage roll around the target", () => {
    const e = feature(ThunderingStoneClub, "Thundering Stone Club", "Hit: 12 (2d8 + 3) bludgeoning damage. The club can release a burst of thunderous energy that deals 7 (2d6) thunder damage to each creature, other than the giant, within 20 feet of the target.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, noTemplate: true });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Thunder Burst", id: "ddbStoneClubBst1", type: "damage" }, build: { damageParts: [{ number: 2, denomination: 6, types: ["thunder"] }], targetOverride: { template: { type: "radius", size: "20" } } } }]);
  });

  it("brands the target with dim light and no invisibility", () => {
    const e = feature(SearingScepter, "Searing Scepter", "Hit: 10 (2d6 + 3) fire damage, and the target is magically branded. A branded creature can't become invisible and sheds dim light in a 10-foot radius for 12 hours.");
    expect(e.activity).toMatchObject({ noTemplate: true });
    expect(e.effects).toMatchObject([{ name: "Searing Scepter: Branded", activityTypesMatch: ["attack"], changes: [{ key: "system.traits.ci.value", value: "invisible" }], tokenChanges: [{ key: "token.light.dim", type: "upgrade", value: "10" }], options: { durationSeconds: 43200 } }]);
  });

  it("gives the giant half cover while the armor smokes", () => {
    const e = feature(FurnaceArmor, "Furnace Armor (Requires Fire Rune)", "Smoke pours out around the test giant for 1 minute, and while it does the giant has half cover.");
    expect(e.activity).toMatchObject({ targetSelf: true, noTemplate: true });
    expect(e.effects).toMatchObject([{ statuses: ["coverHalf"], options: { durationSeconds: 60 } }]);
  });

  it("gives attackers Disadvantage until the end of the mutate's next turn", () => {
    const e = feature(PhantasmalDuplicates, "Phantasmal Duplicates", "Copies of the test mutate flicker around it until the end of its next turn, and attack rolls against the test mutate are made with disadvantage meanwhile.");
    expect(e.effects).toMatchObject([{ options: { expiry: "targetEnd" }, ac5eChanges: [{ key: "flags.automated-conditions-5e.grants.attack.disadvantage" }], midiChanges: [{ key: "flags.midi-qol.grants.disadvantage.attack.all" }] }]);
  });

  it("gives one creature Disadvantage on checks, saves and attacks until the end of its next turn", () => {
    const e = feature(Mindbreaker, "Mindbreaker", "The test mind targets a creature within 90 feet, and the target suffers disadvantage on all ability checks, attack rolls, and saving throws until the end of the target's next turn.");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "1", rangeValue: 90 });
    expect(e.effects).toMatchObject([{ activityTypesMatch: ["utility"], options: { expiry: "targetEnd" } }]);
    expect(e.effects[0].changes).toHaveLength(13);
  });

  it("charms with half speed and no reactions, the damage on the target's turns", () => {
    const e = feature(PsionicCrown, "Psionic Crown (Recharge 5-6)", "One creature within 30 feet must succeed on a DC 12 Wisdom saving throw or have the charmed condition for 1 minute. A creature charmed this way can't take reactions, its speed is halved, and it takes 4 (1d8) psychic damage at the start of each of its turns.");
    expect(e.effects).toMatchObject([{ name: "Psionic Crown: Charmed", statuses: ["Charmed"], activityTypesMatch: ["save"], changes: [{ key: expect.stringContaining("movement") }], options: { durationSeconds: 60 } }]);
    expect(e.effects[0].midiChanges).toHaveLength(1);
    expect(e.effects[0].ac5eChanges).toHaveLength(1);
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Ongoing Damage", type: "damage" }, build: { activationOverride: { type: "turnStart" } } }]);
  });

  it("places the wave as a cube at range", () => {
    const e = feature(RollingHills, "Rolling Hills (Recharge 6)", "Earth rises from a point on the ground within 90 feet of the test cradle, a wave up to 20 feet long, up to 20 feet tall, and up to 20 feet wide.");
    expect(e.activity).toMatchObject({ overrideTarget: true, rangeValue: 90, data: { target: { template: { type: "cube", size: "20" } } } });
    expect(e.effects).toEqual([]);
  });

  it("buries a creature failing the wave's save", () => {
    const e = feature(RollingHills, "Rolling Hills (Recharge 6)", "Earth rises from a point on the ground within 90 feet of the test cradle, a wave up to 20 feet long, up to 20 feet tall, and up to 20 feet wide. A failed save leaves a creature prone and buried. A buried creature has the restrained condition, has total cover, and can't breathe.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ name: "Rolling Hills: Buried", statuses: ["Prone", "Restrained", "coverTotal", "suffocation"], activityTypesMatch: ["save"] }]);
  });
});

describe("Planescape and Minecraft monster enrichers", () => {
  it("weakens the target, with Poisoned only where the text says so", () => {
    const base = "The test dragon exhales light in a 30-foot cone. Each creature there must make a DC 15 Constitution saving throw, taking 9 (2d8) force damage on a failed save and being weakened. While the creature is in this state, attack rolls against it have advantage";
    const repeat = ". A weakened creature can repeat the save whenever its turn ends, and one success frees it.";
    const plain = feature(TimeBreath, "Time Breath (Recharge 5-6)", `${base}${repeat}`);
    expect(plain.clearAutoEffects).toBe(true);
    expect(plain.effects).toMatchObject([{ name: "Weakened", statuses: [], activityTypesMatch: ["save"], ac5eChanges: [{ key: "flags.automated-conditions-5e.grants.attack.advantage" }], midiChanges: [{ key: "flags.midi-qol.grants.advantage.attack.all" }], options: { expiry: null, durationSeconds: null } }]);
    const poisoned = feature(TimeBreath, "Time Breath (Recharge 5-6)", `${base}, and it has the poisoned condition${repeat}`);
    expect(poisoned.effects[0].statuses).toEqual(["Poisoned"]);
    expect(feature(TimeBreath, "Time Breath", "Each creature takes 9 (2d8) force damage.").effects).toEqual([]);
  });

  it("picks the damage type from the form in the stat block's name", () => {
    const text = "Hit: 13 (2d12) necrotic damage if the test incarnate is a Fiend or radiant damage if the test incarnate is a Celestial.";
    const celestial = feature(EnergyBolt, "Energy Bolt", text, { ddbMonster: { name: "Test Incarnate (Celestial Form)" } });
    expect(celestial.activity).toMatchObject({ removeDamageParts: true, damageParts: [{ number: 2, denomination: 12, types: ["radiant"] }] });
    expect(celestial.override?.data?.["system.damage.base"]).toMatchObject({ types: ["radiant"] });
    const fiend = feature(PlanarExhalation, "Planar Exhalation", text, { ddbMonster: { name: "Test Incarnate (Fiend Form)" } });
    expect(fiend.activity).toMatchObject({ primaryOnly: true, damageParts: [{ types: ["necrotic"] }] });
    const unnamed = feature(PlanarExhalation, "Planar Exhalation", text, { ddbMonster: { name: "Test Incarnate" } });
    expect(unnamed.activity?.damageParts?.[0].types).toEqual(["necrotic", "radiant"]);
  });

  it("keeps the cone's damage and rolls the lingering gas separately", () => {
    const e = feature(HarmfulBreath, "Harmful Breath (Recharge 5-6)", "The test dragon exhales gas in a 30-foot cone. Each creature there must make a DC 15 Constitution saving throw, taking 21 (6d6) necrotic damage on a failed save, or half as much damage on a successful one. A 20-foot-high, 15-foot-radius cylinder of gas lingers there. Any creature that starts its turn in the cylinder takes 7 (2d6) necrotic damage.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, damageParts: [{ number: 6, denomination: 6, types: ["necrotic"] }] });
    const [gas, damage] = e.additionalActivities;
    expect(gas).toMatchObject({ id: "ddbHarmfulGas001", init: { name: "Lingering Gas", type: "utility" }, build: { activationOverride: { type: "special" }, rangeOverride: { units: "spec" }, targetOverride: { template: { type: "cylinder", size: "15", height: "20" } }, durationOverride: { value: "1", units: "round" } }, overrides: { noConsumeTargets: true, noeffect: true } });
    expect(gas.overrides?.data?.behaviors).toMatchObject([{ type: "ddbMacro", config: { events: ["tokenTurnStart"], args: { activityName: "Gas Damage" } } }]);
    expect(damage).toMatchObject({ id: "ddbHarmfulGasDmg", init: { name: "Gas Damage", type: "damage" }, build: { damageParts: [{ number: 2, denomination: 6, types: ["necrotic"] }], activationOverride: { type: "special" } }, overrides: { noeffect: true, noTemplate: true } });
  });

  it("moves the cursed target's extra damage off the save", () => {
    const e = feature(InvokeWeakness, "Invoke Weakness (Recharge 5-6)", "The test rilmani targets a creature within 60 feet, which must succeed on a DC 14 Wisdom saving throw or be cursed. The next time the test rilmani hits the cursed target with a Test Blade attack, the target takes an extra 9 (2d8) force damage.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Cursed Hit Damage", id: "ddbInvokeWeakHit", type: "damage" }, build: { damageParts: [{ number: 2, denomination: 8, types: ["force"] }], activationOverride: { type: "special", condition: expect.stringContaining("Test Blade") } } }]);
  });

  it("splits the two commands into their own saves and conditions", () => {
    const e = feature(CommandingWords, "Commanding Words", "The target must succeed on a DC 12 Wisdom saving throw or suffer one of these effects (choose one or roll a d4):1-2: Grovel. The target takes 7 (2d6) psychic damage and has the prone condition.3-4: Cower. The target takes 3 (1d6) psychic damage and has the frightened condition until the end of its next turn.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.activity).toMatchObject({ name: "Grovel", removeDamageParts: true, damageParts: [{ number: 2, denomination: 6, types: ["psychic"] }] });
    expect(e.additionalActivities).toMatchObject([{ duplicate: true, id: "ddbCommandCower1", overrides: { name: "Cower", damageParts: [{ number: 1, denomination: 6 }] } }]);
    expect(e.effects).toMatchObject([
      { statuses: ["Prone"], activityMatch: "Grovel", options: { expiry: null } },
      { statuses: ["Frightened"], activityMatch: "Cower", options: { expiry: "targetEnd" } },
    ]);
    expect(e.effects[0].options?.description).not.toMatch(/3-4/);
  });

  it("restrains with the chains and shields with an AC bonus and a retaliation roll", () => {
    const e = feature(PlanarSmithing, "Planar Smithing", "The test smith picks one (choose one or roll a d4):1-2: Chains. A creature within 30 feet must succeed on a DC 12 Dexterity saving throw or have the restrained condition until the end of its next turn.3-4: Magic Shield. A spectral shield grants the test smith a +3 bonus to its AC until the shield disappears at the start of the test smith's next turn. The first time a creature misses a melee attack roll against the test smith while the shield is conjured, that creature takes 3 (1d6) force damage.");
    expect(e.activity).toMatchObject({ name: "Chains", removeDamageParts: true });
    expect(e.additionalActivities).toMatchObject([
      { init: { name: "Magic Shield", id: "ddbPlanarShield1", type: "utility" }, build: { targetOverride: { affects: { type: "self" } } }, overrides: { noeffect: false } },
      { init: { name: "Shield Retaliation", id: "ddbPlanarShield2", type: "damage" }, build: { damageParts: [{ number: 1, denomination: 6, types: ["force"] }] } },
    ]);
    expect(e.effects).toMatchObject([
      { statuses: ["Restrained"], activityMatch: "Chains", options: { expiry: "targetEnd" } },
      { activityMatch: "Magic Shield", changes: [{ key: "system.attributes.ac.bonus", value: "3" }], options: { expiry: "turnStart" } },
    ]);
  });

  it("gives the explosion its base damage and a charged copy", () => {
    const e = feature(Destruction, "Destruction", "The test creeper explodes in a 15-foot-radius sphere centered on itself. Every other creature in the area must make a DC 11 Dexterity saving throw, taking 7 (2d6) force damage on a failed save, or half as much damage on a successful one. Increase this damage by 3 (1d6) if the test creeper is charged. Objects in the area take 7 (2d6) force damage.");
    expect(e.activity).toMatchObject({ name: "Explode", removeDamageParts: true, damageParts: [{ number: 2, denomination: 6, types: ["force"] }], data: { target: { template: { type: "sphere", size: "15" } }, range: { units: "self" } } });
    expect(e.additionalActivities).toMatchObject([{ duplicate: true, id: "ddbCreeperCharge", overrides: { name: "Explode (Charged)", damageParts: [{ number: 2, denomination: 6 }, { number: 1, denomination: 6, types: ["force"] }] } }]);
  });

  it("reads the rod's save from the burst, not the snapping check", () => {
    const e = feature(BlazeRod, "Blaze Rod", "A creature can try to snap the rod, doing so with a successful DC 12 Strength check. The rod bursts in a 5-foot-radius sphere. Each creature there must make a DC 12 Dexterity saving throw, taking 3 (1d6) fire damage on a failed save, or half as much damage on a successful one.");
    expect(e.activity).toMatchObject({ activationType: "special", activationCondition: expect.stringContaining("DC 12 Strength check"), data: { save: { ability: ["dex"], dc: { formula: "12" } } } });
  });
});

describe("Tal'Dorei monster enrichers", () => {
  it("rolls the hit's extra damage apart from the restraining save", () => {
    const e = feature(BrambleShot, "Bramble Shot (2/Short Rest)", "The test archer's shot sprouts thorns. The attack deals an extra 9 (2d8) piercing damage, and the target must succeed on a DC 14 Strength saving throw or be restrained.");
    expect(e.activity).toEqual({ primaryOnly: true, removeDamageParts: true, activationType: "special", activationCondition: expect.stringContaining("hit") });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Bramble Damage", id: "ddbBrambleShotDm", type: "damage" }, build: { damageParts: [{ number: 2, denomination: 8, types: ["piercing"] }], allowCritical: true, activationOverride: { type: "special" } } }]);
    expect(feature(BrambleShot, "Bramble Shot", "The target must succeed on a DC 14 Strength saving throw or be restrained.").activity).toBeNull();
  });

  it("names the touch's save Harm and adds a Heal spending the same use", () => {
    const e = feature(TouchOfLifeAndDeath, "Touch of Life and Death", "The test knight touches a creature within 5 feet and either mends or wounds it, restoring 11 (2d10) hit points or dealing 11 (2d10) necrotic damage. An unwilling creature can avoid either with a successful DC 15 Dexterity saving throw.");
    expect(e.activity).toEqual({ name: "Harm" });
    const [heal] = e.additionalActivities;
    expect(heal).toMatchObject({ init: { name: "Heal", id: "ddbTouchLifeHeal", type: "heal" }, build: { generateHealing: true, healingPart: { number: 2, denomination: 10, types: ["healing"] }, generateConsumption: true, activationOverride: { type: "action" }, rangeOverride: { value: "5", units: "ft" } }, overrides: { noeffect: true } });
    expect(heal.build?.consumptionOverride?.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(heal.overrides?.noConsumeTargets).toBeUndefined();
  });

  it("adds the named vulnerability to the halved speed", () => {
    const e = feature(Wraithstorm, "Wraithstorm (Recharge 5-6)", "Each creature within 20 feet of the test tree must succeed on a DC 13 Constitution saving throw or have its speed halved and gain vulnerability to slashing damage until the end of the test tree's next turn.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ name: "Wraithstorm: Frail", activityTypesMatch: ["save"], changes: [{ key: expect.stringContaining("movement") }, { key: "system.traits.dv.value", value: "slashing" }], options: { expiry: "sourceEnd" } }]);
    expect(feature(Wraithstorm, "Wraithstorm", "Each creature must succeed on a DC 13 Constitution saving throw or have its speed halved.").effects).toEqual([]);
  });

  it("drops the parser's area for creatures chosen near the monster", () => {
    const e = feature(UpToTargets, "Spirit Away", "The test skeleton and up to two creatures within 10 feet of it slip into the Ethereal Plane. An unwilling creature can resist with a DC 12 Charisma saving throw.");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "2", noTemplate: true, rangeValue: 10, rangeType: "ft" });
  });

  it("knocks the pulled creature prone on a failed save", () => {
    const e = feature(MagneticPulse, "Magnetic Pulse (Recharge 6)", "Each creature in metal armor within 20 feet of the test golem must succeed on a DC 15 Strength saving throw or be pulled next to the test golem, then fall prone.");
    expect(e.effects).toEqual([{ name: "Magnetic Pulse: Prone", statuses: ["Prone"], activityTypesMatch: ["save"] }]);
    expect(feature(MagneticPulse, "Magnetic Pulse", "Each creature must succeed on a DC 15 Strength saving throw or be pulled next to the test golem.").effects).toEqual([]);
  });

  it("splits the charged retaliation from the extra weapon damage", () => {
    const e = feature(ConductiveBody, "Conductive Body", "Lightning damage heals nothing and harms nothing on the test golem. Instead, its weapon attacks deal an extra 5 (1d10) lightning damage until the end of its next turn. Also until then, any creature that touches it or hits it with a melee attack while within 5 feet of it takes 9 (2d8) lightning damage.");
    expect(e.activity).toMatchObject({ name: "Charged Retaliation", removeDamageParts: true, damageParts: [{ number: 2, denomination: 8, types: ["lightning"] }], noTemplate: true, targetType: "creature", targetCount: "1", activationType: "special" });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Charged Weapon Damage", id: "ddbConductiveWpn", type: "damage" }, build: { damageParts: [{ number: 1, denomination: 10, types: ["lightning"] }], allowCritical: true } }]);
  });

  it("heals the printed dice of a cast healing spell on one creature in range", () => {
    const e = feature(CastHealing, "Healing Word (3rd Level)", "The test cleric casts healing word, restoring 9 (3d4 + 2) hit points to itself or another creature it can see within 30 feet of it.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "1", noTemplate: true, rangeValue: 30, rangeType: "ft", data: { healing: { number: 3, denomination: 4, bonus: "2", types: ["healing"] }, consumption: { targets: [{ type: "spellSlots", value: "1", target: "3" }], scaling: { allowed: false } } } });
    const unlevelled = feature(CastHealing, "Healing Word", "The test cleric casts healing word, restoring 9 (3d4 + 2) hit points to itself or another creature it can see within 30 feet of it.");
    expect(unlevelled.activity?.data?.consumption).toBeUndefined();
    const plain = feature(CastHealing, "Healing Word (1/Day)", "The test cleric casts healing word.");
    expect(plain.type).toBeNull();
    expect(plain.activity).toBeNull();
  });

  it("gives concentration saves Advantage", () => {
    const e = feature(ConcentrationAdvantage, "Focused", "The test mage has advantage on Constitution saving throws made to maintain concentration on spells.");
    expect(e.effects).toMatchObject([{ options: { transfer: true }, changes: [{ key: "system.attributes.concentration.roll.mode" }] }]);
    expect(feature(ConcentrationAdvantage, "Focused", "The test mage has advantage on Wisdom saving throws.").effects).toEqual([]);
  });

  it("adds the extra critical dice to melee weapon criticals", () => {
    const e = feature(BrutalCritical, "Brutal Critical", "When the test brute scores a critical hit, it rolls double weapon damage dice as usual, then rolls two additional weapon damage dice.");
    expect(e.effects).toMatchObject([{ options: { transfer: true }, changes: [{ key: "flags.dnd5e.meleeCriticalDamageDice", value: "2", type: "add" }] }]);
    expect(feature(BrutalCritical, "Brutal Critical", "The test brute rolls 1 additional weapon damage die.").effects[0].changes?.[0].value).toBe("1");
    expect(feature(BrutalCritical, "Brutal Critical", "The test brute hits hard.").effects).toEqual([]);
  });

  it("offers both types of an either/or damage the monster picks", () => {
    const reply = feature(ChosenDamageType, "Rebuke", "When a creature hits the test priest, it deals 3 (1d6) cold or thunder damage to it (its choice).");
    expect(reply.activity?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 6, types: ["cold", "thunder"] });
    const textOrder = feature(ChosenDamageType, "Smite", "The test knight deals an extra 7 (2d6) radiant or necrotic damage (its choice).");
    expect(textOrder.activity?.damageParts?.[0].types).toEqual(["radiant", "necrotic"]);
    expect(reply.activity?.allowCritical).toBeUndefined();
    const onHit = feature(ChosenDamageType, "Smite", "The test knight deals an extra 7 (2d6) radiant or necrotic damage (his choice) when he hits a target with a weapon attack.");
    expect(onHit.activity).toMatchObject({ allowCritical: true });
    const melee = feature(ChosenDamageType, "Kin Strikes", "Until the end of its turn, the test brute's melee attacks each deal an extra 3 (1d6) damage of a type determined by its clan: cold (frost clan), or fire (flame clan).");
    expect(melee.activity).toMatchObject({ allowCritical: true });
    const repeated = feature(ChosenDamageType, "Flare", "Each enemy takes 3 (1d6) acid damage or poison damage (its choice).");
    expect(repeated.activity?.damageParts?.[0].types).toEqual(["acid", "poison"]);
  });
});

describe("Eldraine and Mortuary monster enrichers", () => {
  it("grapples and restrains on a vine hit", () => {
    const e = feature(CrushingVine, "Crushing Vine", "Hit: 9 (2d6 + 2) bludgeoning damage, and a struck creature has the grappled condition (escape DC 13). While grappled this way it also has the restrained condition.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ activityTypesMatch: ["attack"], statuses: ["Grappled", "Restrained"] }]);
    expect(feature(CrushingVine, "Crushing Vine", "Hit: 9 (2d6 + 2) bludgeoning damage. If the target is a creature, it has the grappled condition (escape DC 13).").effects).toEqual([]);
  });

  it("grapples and restrains the attacker on a failed save", () => {
    const e = feature(EntanglingGrowth, "Entangling Growth", "Vines lash the attacker, which makes a DC 12 Strength saving throw. On a failed save it is held: the grappled condition (escape DC 12), plus the restrained condition until no longer grappled.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ activityTypesMatch: ["save"], statuses: ["Grappled", "Restrained"], options: { durationSeconds: 60 } }]);
  });

  it("puts the failed save's creature to sleep for the stated hours", () => {
    const e = feature(LullabyOfHonks, "Lullaby of Honks", "Each creature of the test goose's choice within 5 feet of it makes a DC 12 Constitution saving throw. On a failed save, a creature takes 3 (1d6) thunder damage and falls asleep. A creature asleep this way has the unconscious condition for 2 hours.");
    expect(e.activity).toEqual({ targetType: "creature", targetChoice: true });
    expect(e.effects).toMatchObject([{ name: "Magical Slumber", activityTypesMatch: ["save"], statuses: ["Unconscious"], daeSpecialDurations: ["isDamaged"], options: { expiry: null, durationSeconds: 7200 } }]);
    expect(feature(LullabyOfHonks, "Lullaby of Honks", "Each creature within 5 feet of it makes a DC 12 Constitution saving throw.").activity).toBeNull();
  });

  it("rolls the optional psychic damage apart from the fire", () => {
    const e = feature(MalevolentFlare, "Malevolent Flare", "The test kite spits flame at one creature it can see within 30 feet of itself. The target must make a DC 14 Dexterity saving throw. On a failed save, the target takes 9 (2d8) fire damage and suffers one of these effects: The target must use its reaction to attack another creature. The target takes 6 (1d12) psychic damage. A success halves the fire.");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, damageParts: [{ number: 2, denomination: 8, types: ["fire"] }] });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Psychic Flare", id: "ddbMalevolentPsy", type: "damage" }, build: { damageParts: [{ number: 1, denomination: 12, types: ["psychic"] }], activationOverride: { type: "special" }, rangeOverride: { value: "30", units: "ft" } } }]);
  });

  it("gives Disadvantage on concentration saves until the end of the creature's next turn", () => {
    const e = feature(MindWrackingHowl, "Mind-Wracking Howl", "A creature failing takes 7 (2d6) psychic damage, with disadvantage on Constitution saving throws to maintain concentration until the end of its next turn.");
    expect(e.effects).toMatchObject([{ activityTypesMatch: ["save"], changes: [{ key: "system.attributes.concentration.roll.mode" }], options: { expiry: "targetEnd" } }]);
  });

  it("marks the creature for death: no healing, death save Disadvantage, attackers' Advantage", () => {
    const e = feature(MournfulKeening, "Mournful Keening", "A failing creature is marked for death for a minute: it can't regain hit points, it has disadvantage on death saving throws, and attack rolls against it gain advantage.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{
      name: "Marked for Death",
      changes: [{ key: "system.traits.di.value", value: "healing" }, { key: "system.attributes.death.roll.mode" }],
      ac5eChanges: [{ key: "flags.automated-conditions-5e.grants.attack.advantage" }],
      midiChanges: [{ key: "flags.midi-qol.grants.advantage.attack.all" }],
      options: { durationSeconds: 60 },
    }]);
  });

  it("wreathes the target in light until the end of the attacker's next turn", () => {
    const e = feature(ShiningStrike, "Shining Strike", "Hit: 4 (1d8) radiant damage, and the target must succeed on a DC 12 Dexterity saving throw or be wreathed in light until the end of the test sprite's next turn.");
    expect(e.effects).toMatchObject([{ name: "Wreathed in Light", activityTypesMatch: ["save"], ac5eChanges: [{ key: "flags.automated-conditions-5e.grants.attack.advantage" }], options: { expiry: "sourceEnd" } }]);
  });

  it("turns invisible with the teleport", () => {
    const e = feature(CapriciousStep, "Capricious Step", "Immediately after taking damage, the test fae magically has the invisible condition and teleports to an unoccupied space it can see within 20 feet of itself.");
    expect(e.type).toBe("teleport");
    expect(e.effects).toContainEqual(expect.objectContaining({ activityTypesMatch: ["teleport"], statuses: ["Invisible"], options: expect.objectContaining({ expiry: "sourceEnd" }) }));
  });
});

describe("Eve of Ruin monster enrichers", () => {
  it("rolls a reaction's damage reduction", () => {
    const e = feature(DamageReduction, "Absorb Blow", "When struck by an attack roll, the test beetle hardens its shell, reducing the damage it takes by 7 (2d6).");
    expect(e.activity).toEqual({ data: { roll: { formula: "2d6", name: "Damage Reduction", visible: true, prompt: false } } });
    expect(feature(DamageReduction, "Absorb Blow", "The test beetle hardens its shell and takes no extra damage this turn.").activity).toBeNull();
    expect(feature(DamageReduction, "Stony Hide", "Response: The test golem reduces the damage it takes from the attack by 9 (2d4 + 4).").activity)
      .toEqual({ data: { roll: { formula: "2d4 + 4", name: "Damage Reduction", visible: true, prompt: false } } });
  });

  it("offers every listed type for a weapon's chosen extra damage, and lets it crit", () => {
    const e = feature(ChosenDamageType, "Chromatic Rapier", "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d8 + 2) piercing damage plus 7 (2d6) cold, fire, or thunder damage (the test duelist's choice).");
    expect(e.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, allowCritical: true, damageParts: [{ number: 2, denomination: 6, types: ["cold", "fire", "thunder"] }] });
  });

  it("gives a timed self effect with flight, poison immunity and Advantage against the wounded", () => {
    const e = feature(AbyssalVisage, "Abyssal Visage (2/Day)", "The test witch takes a fiendish shape for 1 minute and gains a flying speed of 40 feet. In that shape she is immune to poison damage. She is also immune to the poisoned condition. She attacks with advantage, which applies against any creature that doesn't have all its hit points.");
    expect(e.activity).toEqual({ targetSelf: true, noTemplate: true });
    expect(e.effects).toMatchObject([{
      activityTypesMatch: ["utility"],
      changes: [{ key: "system.attributes.movement.speeds.fly", value: "40" }, { key: "system.traits.di.value", value: "poison" }, { key: "system.traits.ci.value", value: "poisoned" }],
      ac5eChanges: [{ key: "flags.automated-conditions-5e.attack.advantage", value: "opponentActor.attributes.hp.value < opponentActor.attributes.hp.max" }],
      options: { durationSeconds: 60 },
    }]);
  });

  it("reads the wounded-target Advantage with a curly apostrophe, and no immunity the text does not give", () => {
    const e = feature(AbyssalVisage, "Abyssal Visage (2/Day)", "The test witch gains a flying speed of 30 feet for 1 minute. She attacks with advantage, which applies against any creature that doesn’t have all its hit points.");
    expect((e.effects[0].changes ?? []).map((c: { key: string }) => c.key)).toEqual(["system.attributes.movement.speeds.fly"]);
    expect(e.effects[0].ac5eChanges).toMatchObject([{ key: "flags.automated-conditions-5e.attack.advantage" }]);
  });

  it("gives a sphere centred on the witch a self range beside the teleport", () => {
    const e = feature(ArcaneRebuff, "Arcane Rebuff", "After taking damage, the test witch releases a burst in a 15-foot-radius sphere centered on herself; creatures there make a DC 15 Dexterity saving throw, taking 13 (2d12) lightning damage on a failure or half on a success. She then teleports to an unoccupied space she can see within 30 feet of herself.");
    expect(e.activity).toEqual({ primaryOnly: true, rangeSelf: true });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Teleport", type: "teleport" }, build: { rangeOverride: { value: "30", units: "ft" } } }]);
  });

  it("moves a phantom's psychic from the save to the target's turns", () => {
    const e = feature(PhantomDeathwolf, "Phantom Deathwolf (Recharge 5-6)", "A creature the test wolf sees within 30 feet makes a DC 13 Intelligence saving throw or has the frightened condition for 1 minute. While it is frightened, the phantom deals 10 (3d6) psychic damage to it at the start of each of its turns.", { isSave: true });
    expect(e.clearAutoEffects).toBe(false);
    expect(e.activity).toEqual({ primaryOnly: true, removeDamageParts: true });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Ongoing Damage", type: "damage" }, build: { damageParts: [{ number: 3, denomination: 6, types: ["psychic"] }], activationOverride: { type: "turnStart" } } }]);
  });

  it("rolls a lodged bolt's removal damage apart from the hit", () => {
    const e = feature(SerratedBolt, "Serrated Bolt", "Ranged Weapon Attack: +5 to hit, range 60 ft., one target. Hit: 7 (2d6) piercing damage. With advantage the bolt sticks, and the target's speed is reduced by 15 feet while it stays. Any creature can pull it out as an action; when the bolt is removed from a creature, that creature takes 3 (1d6) slashing damage.");
    expect(e.activity).toEqual({ primaryOnly: true, removeDamageParts: true });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.additionalActivities).toMatchObject([
      { init: { name: "Lodged Bolt", id: "ddbSerratedLodge", type: "utility" }, overrides: { noeffect: false } },
      { init: { name: "Remove Bolt", id: "ddbSerratedRemov", type: "damage" }, build: { allowCritical: false, damageParts: [{ number: 1, denomination: 6, types: ["slashing"] }] } },
    ]);
    expect(e.effects).toMatchObject([{
      activityMatch: "Lodged Bolt",
      changes: [{ key: "system.attributes.movement.bonus", value: "-15" }],
      options: { durationSeconds: null, expiry: null },
    }]);
  });

  it("leaves a bolt with no Advantage slow to the hit alone", () => {
    const e = feature(SerratedBolt, "Serrated Bolt", "Ranged Weapon Attack: +5 to hit, range 60 ft., one target. Hit: 7 (2d6) piercing damage. When the bolt is removed from a creature, that creature takes 3 (1d6) slashing damage.");
    expect(e.clearAutoEffects).toBe(false);
    expect(e.effects).toEqual([]);
    expect(e.additionalActivities.map((a: IDDBAdditionalActivity) => a.init?.name)).toEqual(["Remove Bolt"]);
  });

  it("gives overdrive Strength Advantage and a faster walk for 1 minute", () => {
    const e = feature(Overdrive, "Overdrive (Recharges after Finishing a Short or Long Rest)", "The test automaton enters a state of overdrive that lasts for 1 minute. It has advantage on Strength checks and Strength saving throws, and its speed increases to 45 feet.");
    expect(e.activity).toEqual({ targetSelf: true, noTemplate: true });
    expect(e.effects).toMatchObject([{
      changes: [{ key: "system.abilities.str.check.roll.mode" }, { key: "system.abilities.str.save.roll.mode" }, { key: "system.attributes.movement.speeds.walk", value: "45" }],
      options: { durationSeconds: 60 },
    }]);
  });

  it("adds an initiative die and Advantage against the frightened", () => {
    const e = feature(EagerBetrayer, "Eager Betrayer", "The test vampire adds 1d6 to its initiative rolls, and it has advantage on attack rolls against any creature that has the frightened condition.");
    expect(e.effects).toMatchObject([{
      changes: [{ key: "system.attributes.init.roll.bonus", value: "1d6" }],
      ac5eChanges: [{ key: "flags.automated-conditions-5e.attack.advantage", value: "opponentActor.statuses.frightened" }],
      options: { transfer: true },
    }]);
  });

  it("parries and rolls the riposte's extra damage", () => {
    const e = feature(ParryingRiposte, "Parrying Riposte", "The test duelist adds 2 to its AC against one melee attack that would hit it, then strikes back at the attacker. On a hit, the target takes an additional 4 (1d8) slashing damage.");
    expect(e.type).toBe("utility");
    expect(e.effects).toMatchObject([{ changes: [{ key: "system.attributes.ac.bonus", value: "2" }], options: { expiry: "sourceStart" } }]);
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Riposte Damage", id: "ddbParryRiposteD", type: "damage" }, build: { allowCritical: true, damageParts: [{ number: 1, denomination: 8, types: ["slashing"] }] } }]);
  });

  it("gives truesight on the actor for 1 hour, leaving the token's vision to dnd5e's sense sync", () => {
    const e = feature(SilverFire, "Silver Fire (2/Day)", "Pale fire wreathes the test mage for 1 hour; while it burns, the mage gains truesight within 20 feet.");
    expect(e.activity).toEqual({ targetSelf: true, noTemplate: true, rangeSelf: true });
    expect(e.effects).toMatchObject([{
      changes: [{ key: "system.attributes.senses.ranges.truesight", value: "20" }],
      options: { durationSeconds: 3600 },
    }]);
    expect(e.effects[0].tokenChanges).toBeUndefined();
  });
});

describe("Infinite Staircase monster enrichers", () => {
  it("places every grenade save in the shared sphere", () => {
    const e = feature(GrenadeLauncher, "Grenade Launcher (Recharge 5-6)", "The test drone lobs a shell at a point it can see within 90 feet of itself. The shell explodes in a 15-foot-radius sphere centered on that point, with one of these effects (drone's choice): Smoke Shell. Each creature there makes a DC 12 Dexterity saving throw, taking 7 (2d6) fire damage on a failure. Sleep Grenade. Each creature there must succeed on a DC 12 Constitution saving throw or have the unconscious condition for 2 hours. The condition ends on a creature early if the creature takes damage.");
    // no primaryOnly: the factory gives the area to every parsed grenade save
    expect(e.activity).not.toHaveProperty("primaryOnly");
    expect(e.activity?.data?.target).toMatchObject({ override: true, affects: { type: "creature" }, template: { count: "1", type: "sphere", size: "15", units: "ft" } });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ activityMatch: "Sleep Grenade", statuses: ["Unconscious"], daeSpecialDurations: ["isDamaged"], options: { durationSeconds: 7200 } }]);
    expect(feature(GrenadeLauncher, "Grenade Launcher", "The test drone fires at one creature.").activity).toBeNull();
  });

  it("sets the tree form's AC, Incapacitated and no movement for its hours", () => {
    const e = feature(TreeShape, "Tree Shape (2/Day)", "The test druid can become a tree and remain in that form for 8 hours. While in this form, her Armor Class is 14, she has the incapacitated condition, and she can't move or speak.");
    expect(e.activity).toEqual({ targetSelf: true, noTemplate: true });
    expect(e.effects).toMatchObject([{
      name: "Tree Shape",
      statuses: ["Incapacitated"],
      changes: [{ key: "system.attributes.ac.override", value: "14" }, { key: "system.attributes.movement.multiplier", value: "0" }],
      options: { expiry: null, durationSeconds: 28800 },
    }]);
  });

  it("gives the next attack against the beam's target Advantage until the source's turn ends", () => {
    const e = feature(NextAttackAdvantage, "Unholy Beam", "Ranged Spell Attack: +5 to hit, range 90 ft., one target. Hit: 10 (3d6) necrotic damage, and the next attack roll made against this target before the end of the test cultist's next turn has advantage.");
    expect(e.effects).toMatchObject([{
      activityTypesMatch: ["attack"],
      daeSpecialDurations: ["isAttacked"],
      midiChanges: [{ key: "flags.midi-qol.grants.advantage.attack.all" }],
      ac5eChanges: [{ key: "flags.automated-conditions-5e.grants.attack.advantage", value: "once" }],
      options: { expiry: "sourceEnd" },
    }]);
  });

  it("turns an activated saving throw aura into an ally emanation for its minutes", () => {
    const e = feature(AuraOfResilience, "Aura of Resilience (1/Day)", "The test knight glows. Its light fills a 15-foot-radius sphere centered on itself. While it shines, the knight and each creature of its choice within the aura have advantage on saving throws. The aura moves with the knight and lasts for 2 minutes.");
    expect(e.activity).toMatchObject({
      targetType: "ally",
      data: {
        duration: { override: true, value: "2", units: "minute" },
        range: { units: "self" },
        target: { affects: { type: "ally" }, template: { type: "radius", size: "15" } },
        behaviors: [{ type: "applyActiveEffect", config: { effects: ["Aura of Resilience"] } }],
      },
    });
    expect(e.effects).toMatchObject([{ name: "Aura of Resilience", standalone: true, changes: [{ key: "save" }] }]);
  });

  it("leaves an aura with no stated duration to the parser", () => {
    const e = feature(AuraOfResilience, "Aura of Resilience", "Its light fills a 15-foot-radius sphere centered on itself. The test knight and each creature of its choice within the aura have advantage on saving throws.");
    expect(e.activity).toBeNull();
    expect(e.effects).toEqual([]);
  });

  it("gives allies in a deception aura a Disadvantage grant on attacks against them", () => {
    const e = feature(AuraOfDeception, "Aura of Deception (1/Day)", "The test priest calls up phantoms, and their mist fills a 10-foot-radius sphere centered on itself. While they swirl, creatures have disadvantage on attack rolls against the test priest and any of the test priest's allies that are in the aura. The aura moves with the priest and lasts for 1 minute.");
    expect(e.activity?.data?.target).toMatchObject({ affects: { type: "ally" }, template: { type: "radius", size: "10" } });
    expect(e.effects).toMatchObject([{
      name: "Aura of Deception",
      midiChanges: [{ key: "flags.midi-qol.grants.disadvantage.attack.all" }],
      ac5eChanges: [{ key: "flags.automated-conditions-5e.grants.attack.disadvantage" }],
    }]);
    expect(feature(AuraOfDeception, "Aura of Deception", "The test priest fills a 10-foot-radius sphere centered on itself with mist.").effects).toEqual([]);
  });

  it("puts enemies near a babbler at Disadvantage to keep concentration", () => {
    const e = feature(ConcentrationDisadvantageAura, "Incessant Gibberish", "Any creature other than a babbler that is within 20 feet of the test babbler and doesn't have the deafened condition has disadvantage on Constitution saving throws to maintain concentration.");
    expect(e.activity).toMatchObject({
      name: "Aura",
      targetType: "enemy",
      data: { range: { units: "self" }, target: { affects: { type: "enemy" }, template: { type: "radius", size: "20" } } },
    });
    expect(e.effects).toMatchObject([{ standalone: true, changes: [{ key: "system.attributes.concentration.roll.mode" }] }]);
    expect(JSON.parse(e.effects[0].changes?.[0].conditions as string)).toEqual({ o: "NOT", v: { k: "statuses.deafened", o: "gte", v: 1 } });
    const hearing = feature(ConcentrationDisadvantageAura, "Incessant Gibberish", "Any creature within 20 feet of the test babbler has disadvantage on Constitution saving throws to maintain concentration.");
    expect(hearing.effects[0].changes?.[0].conditions).toBeUndefined();
    expect(hearing.effects[0].options?.description).not.toMatch(/Deafened/);
    // one effect serves every carrier of the name, so it names no radius
    expect(e.effects[0].options?.description).not.toMatch(/\d+ feet/);
    expect(feature(ConcentrationDisadvantageAura, "Incessant Gibberish", "The test babbler talks a lot.").activity).toBeNull();
  });

  it("swaps the parser's Unconscious for the drain's die penalty", () => {
    const e = feature(DrainMemories, "Drain Memories", "The test web makes a DC 10 Intelligence saving throw demand. On a failed save, the target is drained: until it recovers it must roll a d6 each time it makes an ability check or attack roll, subtracting that number. A fully drained target falls unconscious.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{
      name: "Memory Drained",
      activityTypesMatch: ["save"],
      changes: [{ key: "attack", value: "-1d6" }, { key: "check", value: "-1d6" }],
      options: { expiry: "longRest", durationSeconds: null },
    }]);
  });

  it("poisons until the next turn's end and sleeps on a failed repeat save", () => {
    const e = feature(BreathOfTranquility, "Breath of Tranquility (Recharge 5-6)", "The test sprite breathes a 15-foot cone of mist. Each creature in that area must succeed on a DC 13 Constitution saving throw or have the poisoned condition. Anyone still poisoned will repeat the saving throw at the end of its next turn, gaining the unconscious condition if it fails. A sleeper remains unconscious for 2 hours or until it takes damage.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.additionalActivities).toMatchObject([{
      init: { name: "Repeat Save", id: "ddbBreathTranqSv", type: "save" },
      build: { saveOverride: { ability: ["con"], dc: { formula: "13" } }, activationOverride: { type: "turnEnd" } },
      overrides: { noConsumeTargets: true, noeffect: false },
    }]);
    expect(e.effects).toMatchObject([
      { statuses: ["Poisoned"], activityTypesMatch: ["save"], activityIdsExclude: ["ddbBreathTranqSv"], options: { expiry: "targetEnd" } },
      { statuses: ["Unconscious"], activityMatch: "Repeat Save", daeSpecialDurations: ["isDamaged"], options: { durationSeconds: 7200 } },
    ]);
  });
});

describe("Forge of the Artificer, Borderlands and Hellfire Club monster enrichers", () => {
  const ORIGIN_ADVANTAGE = { key: "flags.automated-conditions-5e.grants.attack.advantage", value: "effectOriginTokenId === tokenId" };

  it("marks the target of a failed save for the marker's attacks", () => {
    const e = feature(MarkedTarget, "Seeker's Glance", "Wisdom Saving Throw: DC 12, one creature the test seer can see within 30 feet. Failure: 7 (2d6) Psychic damage, and the target is marked. The seer has Advantage on attack rolls against a target it has marked. The mark disappears after 2 minutes or when the seer uses this action again. Success: Half damage only.", { isSave: true });
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.effects).toMatchObject([{
      name: "Seeker's Glance: Marked",
      activityTypesMatch: ["save"],
      options: { expiry: null, durationSeconds: 120 },
      ac5eChanges: [ORIGIN_ADVANTAGE],
    }]);
    expect(e.effects[0].options?.description).toBe("Marked: the marker has Advantage on attack rolls against this creature. Ends early if the marker uses this again.");
  });

  it("marks one creature in range with a utility when there is no save", () => {
    const e = feature(MarkedTarget, "Tracker's Brand", "The test scout marks one creature it can see within 90 feet. The mark lasts for 8 hours, until the target dies, or until the scout uses this Bonus Action again. While the target is marked in this way, the target can\u2019t become hidden from the scout and gains no benefit from the Invisible condition against it. While the target is marked in this way, the scout has Advantage on attack rolls against the target.", { isSave: false });
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "1", noTemplate: true, rangeOverride: { units: "ft", value: "90" } });
    expect(e.effects).toMatchObject([{ activityTypesMatch: ["utility"], options: { durationSeconds: 28800 }, ac5eChanges: [ORIGIN_ADVANTAGE] }]);
    expect(e.effects[0].options?.description).toBe("Marked: the marker has Advantage on attack rolls against this creature. While marked, it can't become hidden from the marker, and it gains no benefit from being Invisible against the marker. Ends early if the target dies or the marker uses this again.");
    expect(feature(MarkedTarget, "Tracker's Brand", "The test scout marks a trail for its allies to follow.").effects).toEqual([]);
  });

  it("reads a next-attack Advantage named with a curly apostrophe", () => {
    const e = feature(NextAttackAdvantage, "Grim Dart", "Ranged Attack Roll: +3, range 60 ft. Hit: 5 (1d6 + 2) Necrotic damage, and the next attack roll made against the target before the end of the test acolyte\u2019s next turn has Advantage.");
    expect(e.effects).toMatchObject([{ name: "Grim Dart: Advantage", activityTypesMatch: ["attack"], options: { expiry: "sourceEnd" } }]);
  });

  it("turns a lit target's radius into token light rather than an area", () => {
    const e = feature(LunarWisp, "Lunar Wisp", "Ranged Attack Roll: +4, range 30 ft. Hit: 4 (1d8) Radiant damage, and the target emits Dim Light in a 15-foot radius until the end of the test rider's next turn.");
    expect(e.activity).toEqual({ noTemplate: true });
    expect(e.effects).toMatchObject([{
      name: "Lunar Wisp: Dim Light",
      activityTypesMatch: ["attack"],
      options: { expiry: "sourceEnd" },
      changes: [{ key: "token.light.dim", value: "15" }],
    }]);
    expect(e.effects[0].changes).toHaveLength(1);
    const unseen = feature(LunarWisp, "Lunar Wisp", "Ranged Attack Roll: +4, range 30 ft. Hit: 4 (1d8) Radiant damage, and the target emits Dim Light in a 15-foot radius and can\u2019t benefit from the Invisible condition until the end of the test rider's next turn.");
    expect(unseen.effects[0].changes?.map((c) => c.key)).toEqual(["token.light.dim", "system.traits.ci.value"]);
    expect(feature(LunarWisp, "Lunar Wisp", "Ranged Attack Roll: +4, range 30 ft. Hit: 4 (1d8) Radiant damage.").effects).toEqual([]);
  });

  it("reads a one-attack AC bonus the source gives itself or an ally", () => {
    const e = feature(Protection, "Warding Flash", "Trigger: The test warden or an ally it can see is hit with an attack roll. Response: The warden adds 3 to its or the ally's AC against that attack.");
    expect(e.effects).toMatchObject([{
      changes: [{ key: "system.attributes.ac.bonus", value: "3" }],
      options: { expiry: "sourceStart" },
      daeSpecialDurations: ["isAttacked"],
    }]);
    expect(e.activity).not.toHaveProperty("targetSelf");
    // midi-qol would aim the reaction at the attacker
    expect(e.activity).toMatchObject({ midiManualReaction: true });
  });

  it("gives a timed invisibility trick its minutes", () => {
    const e = makeEnricherData(VanishingTrick, {
      name: "Vanishing Trick (2/Day)",
      ddbParser: { strippedHtml: "The test jester has the Invisible condition for 5 minutes. It ends early if the jester attacks." },
    });
    expect(e.activity).toMatchObject({ targetType: "self", rangeSelf: true, data: { duration: { override: true, value: "5", units: "minute" } } });
    // not concentration, and it ends on an attack or damage dealt rather than on a spell or action
    expect(e.effects).toHaveLength(2);
    for (const effect of e.effects) {
      expect(effect.daeSpecialDurations).toEqual(["1Attack", "DamageDealt"]);
      expect(effect).not.toHaveProperty("midiProperties");
    }
    const plain = makeEnricherData(VanishingTrick, {
      name: "Vanishing Trick",
      ddbParser: { strippedHtml: "The test jester turns invisible until it attacks." },
    });
    expect(plain.activity).toEqual({ targetType: "self", rangeSelf: true });
  });
});

describe("Netheril's Fall, Book of Hungers, Lorwyn and Lamordia monster enrichers", () => {
  it("turns a restorative slumber into self Temporary Hit Points, a turn's sleep and a minute's Advantage", () => {
    const e = feature(NameSleep, "Name Sleep (Recharge 5-6)", "The test giant dozes off. The giant gains 15 Temporary Hit Points and has the Unconscious condition until it takes damage or the end of its next turn. The giant has Advantage on ability checks and saving throws for 2 minutes.");
    expect(e.activity).toMatchObject({ name: "Temporary Hit Points", targetSelf: true, data: { healing: { types: ["temphp"] } } });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([
      { statuses: ["Unconscious"], activityTypesMatch: ["heal"], options: { expiry: "targetEnd", durationSeconds: null, description: expect.stringContaining("Without DAE and midi-qol") }, daeSpecialDurations: ["isDamaged"] },
      { activityTypesMatch: ["heal"], options: { expiry: null, durationSeconds: 120 }, changes: [{ key: "check" }, { key: "save" }] },
    ]);
    expect(feature(NameSleep, "Name Sleep", "The test giant gains 15 Temporary Hit Points.").effects).toEqual([]);
  });

  it("subtracts a die from the next save after the hit", () => {
    const e = feature(BefuddlingRay, "Befuddling Ray", "Ranged Attack Roll: +4, range 30 ft. Hit: 5 (1d4 + 3) Psychic damage, and the target subtracts 1d6 from the next saving throw it makes before the end of the test trickster\u2019s next turn.");
    expect(e.effects).toMatchObject([{
      activityTypesMatch: ["attack"],
      options: { expiry: "sourceEnd" },
      daeSpecialDurations: ["isSave"],
      changes: [{ key: "save", value: "-1d6" }],
    }]);
    expect(feature(BefuddlingRay, "Befuddling Ray", "Ranged Attack Roll: +4, range 30 ft. Hit: 5 (1d4 + 3) Psychic damage.").effects).toEqual([]);
  });

  it("lowers a failed save's armor AC until removed", () => {
    const e = feature(SabotagingSwipe, "Sabotaging Swipe", "Dexterity Saving Throw: DC 11. Failure: The armor takes a -2 penalty to the AC it offers.");
    expect(e.effects).toMatchObject([{
      activityTypesMatch: ["save"],
      options: { expiry: null, durationSeconds: null },
      changes: [{ key: "system.attributes.ac.bonus", value: "-2" }],
    }]);
  });

  it("keeps midi-qol from running the armor save on every hit", async () => {
    const e = feature(SabotagingSwipe, "Sabotaging Swipe", "Dexterity Saving Throw: DC 11. Failure: The armor takes a -2 penalty to the AC it offers.");
    e.document = { system: { activities: { a: { type: "attack" }, s: { type: "save" } } }, effects: [] };
    await e.cleanup();
    expect(e.document.system.activities.s.midiProperties).toEqual({ otherActivityCompatible: false });
    expect(e.document.system.activities.a.midiProperties).toBeUndefined();
  });

  it.each([
    ["Failure: 14 (4d6) damage (roll 1d4 to determine damage type: 1-Cold; 2-Fire; 3-Necrotic; 4-Radiant). Success: Half damage.", 4, 6, ["cold", "fire", "necrotic", "radiant"]],
    ["Hit: 5 (2d4) damage. Roll a d4 to determine the damage type: 1, radiant; 2, acid; 3, thunder; 4, cold.", 2, 4, ["radiant", "acid", "thunder", "cold"]],
    ["Hit: 8 (1d8 + 4) Slashing damage plus 4 (2d4) damage (roll 1d6 to determine damage type: 1. Poison, 2. Fire, 3. Force).", 2, 4, ["poison", "fire", "force"]],
  ])("types the untyped rolled part in the listed order: %s", async (text, number, denomination, types) => {
    expect(RolledDamageType.matches(text)).toBe(true);
    const e = feature(RolledDamageType, "Test Blast", text);
    e.document = {
      system: {
        damage: { base: { number: 1, denomination: 8, types: ["slashing"] } },
        activities: { a: { type: "attack", damage: { parts: [{ number, denomination, types: [] }, { number: 9, denomination: 4, types: [] }] } } },
      },
      effects: [],
    };
    await e.cleanup();
    expect(e.document.system.activities.a.damage.parts[0].types).toEqual(types);
    expect(e.document.system.activities.a.damage.parts[1].types).toEqual([]);
    expect(e.document.system.damage.base.types).toEqual(["slashing"]);
  });

  it("types an untyped weapon base and ignores a single named type", async () => {
    const e = feature(RolledDamageType, "Test Blast", "Hit: 5 (2d4) damage. Roll a d4 to determine the damage type: 1, acid; 2, cold; 3, fire; 4, lightning.");
    e.document = { system: { damage: { base: { number: 2, denomination: 4, types: [] } }, activities: {} }, effects: [] };
    await e.cleanup();
    expect(e.document.system.damage.base.types).toEqual(["acid", "cold", "fire", "lightning"]);
    expect(RolledDamageType.matches("Failure: 14 (4d6) Fire damage.")).toBe(false);
  });

  it("splits a domain's border damage from its long rest Exhaustion save", () => {
    const e = feature(NedragaardKeep, "Test Keep", "Test Domain. Closing the Borders. While the borders are closed, a creature that enters the Mists for the first time on a turn or starts its turn there takes 7 (2d6) Cold damage plus 4 (1d8) Psychic damage. Guilt. Whenever a creature finishes a Long Rest in the domain, the creature must succeed on a DC 12 Constitution saving throw or gain 1 Exhaustion level.");
    expect(e.activity).toMatchObject({ name: "Guilt of Sithicus", activationType: "special", data: { damage: { parts: [] } } });
    const [border] = e.additionalActivities;
    expect(border.init).toEqual({ name: "Closing the Borders", type: "damage" });
    expect((border.overrides?.data as { damage?: { parts?: unknown } } | undefined)?.damage?.parts).toMatchObject([
      { number: 2, denomination: 6, types: ["cold"] },
      { number: 1, denomination: 8, types: ["psychic"] },
    ]);
    expect(feature(NedragaardKeep, "Test Keep", "The border mists burn for 7 (2d6) Fire damage.").activity).toBeNull();
  });
});

describe("Ravenloft: The Horrors Within monster enrichers", () => {
  it("offers an ally's next-attack Advantage or the listed resistances, one chosen", () => {
    const e = feature(BolsterAllies, "Bolster Allies", "The test captain chooses up to four allies within 30 feet. Each target that can hear her has her choice of (A) Advantage on the next attack roll it makes before the end of its next turn or (B) Resistance to Cold and Fire damage until the end of its next turn.");
    expect(e.activity).toMatchObject({ targetType: "ally", targetCount: "4", rangeValue: 30, data: { midiProperties: { chooseEffects: true } } });
    expect(e.effects).toMatchObject([
      { name: "Bolster Allies: Advantage", options: { expiry: "targetEnd" }, daeSpecialDurations: ["1Attack"], changes: [{ key: "attack" }] },
      { name: "Bolster Allies: Resistance", options: { expiry: "targetEnd" }, changes: [{ key: "system.traits.dr.value", value: "cold" }, { key: "system.traits.dr.value", value: "fire" }] },
    ]);
    for (const effect of e.effects) expect(effect.options?.description).toContain("apply the other effect to the rest by hand");
  });

  it("ends a legendary veil of invisibility at the start of the caster's own turn or on damage dealt", () => {
    const e = makeEnricherData(ShadowVeil, {
      name: "Shadow Veil",
      actions: null,
      ddbParser: { strippedHtml: "The test spy gives itself the Invisible condition until the start of its next turn. The condition ends early immediately after it deals damage." },
    });
    expect(e.effects.length).toBeGreaterThan(0);
    for (const effect of e.effects) {
      expect(effect.options?.expiry).toBe("sourceStart");
      expect(effect.daeSpecialDurations).toEqual(["DamageDealt"]);
      expect(effect.midiProperties).toBeUndefined();
    }
  });

  it("moves an attached device's damage off the save", () => {
    const e = feature(DeadlyContraption, "Deadly Contraption", "Dexterity Saving Throw: DC 13, one creature within 30 feet. Failure: 9 (2d8) Slashing damage. Failure or Success: A device attaches to the target until the start of the test tinker's next turn. If the target willingly moves 5 feet or more before then, the target takes 3 (1d6) Slashing damage.");
    expect((e.activity?.data as { damage?: { parts?: unknown } } | undefined)?.damage?.parts).toMatchObject([{ number: 2, denomination: 8, types: ["slashing"] }]);
    const [move] = e.additionalActivities;
    expect(move.init).toEqual({ name: "Moves While Attached", type: "damage" });
    expect((move.overrides?.data as { damage?: { parts?: unknown } } | undefined)?.damage?.parts).toMatchObject([{ number: 1, denomination: 6, types: ["slashing"] }]);
    expect(move.overrides?.data?.range).toMatchObject({ units: "spec", override: true });
  });

  it("gives an implosion's nearby creatures their own damage roll and keeps the other surges", async () => {
    const e = feature(WildMagicSurge, "Wild Magic Surge", "1: Eye Blight. Constitution Saving Throw: DC 15. Failure: The target has the Blinded condition.2: Implode. Dexterity Saving Throw: DC 15. Failure: The target takes 7 (2d6) Force damage. Failure or Success: Each creature within 5 feet of the target takes 7 (2d6) Force damage.");
    expect(e.keepParsedActivities).toBe(true);
    expect((e.additionalActivities[0].overrides?.data as { damage?: { parts?: unknown } } | undefined)?.damage?.parts).toMatchObject([{ number: 2, denomination: 6, types: ["force"] }]);
    expect(e.additionalActivities[0].overrides?.data).toMatchObject({
      range: { units: "spec", special: "Within 5 feet of Implode's target" },
      target: { affects: { type: "creature", count: "" } },
    });
    e.document = { system: { activities: { a: { type: "save", name: "2: Implode", damage: { parts: [{ number: 2, denomination: 6 }, { number: 2, denomination: 6 }] } } } }, effects: [] };
    await e.cleanup();
    expect(e.document.system.activities.a.damage.parts).toHaveLength(1);
  });

  it("adds Concentration Disadvantage to a disrupting hit", () => {
    const e = feature(DisruptingBurst, "Disrupting Burst", "Hit: 7 (2d6) Psychic damage. The target can't take Reactions until the end of its next turn, and it has Disadvantage on saving throws to maintain Concentration until the end of its next turn.");
    expect(e.effects).toMatchObject([{ activityTypesMatch: ["attack"], options: { expiry: "targetEnd" }, changes: [{ key: "system.attributes.concentration.roll.mode" }] }]);
  });

  it("puts a poison's damage penalty on its Poisoned effect", () => {
    const e = feature(ToxinWave, "Toxin Wave", "Failure: The target has the Poisoned condition until the end of its next turn. While Poisoned, the target subtracts 1d4 from its damage rolls.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ statuses: ["Poisoned"], options: { expiry: "targetEnd" }, changes: [{ key: "damage", value: "-1d4" }] }]);
  });

  it("restrains an impaled target until it is freed", () => {
    const e = feature(ImpalingSpear, "Impaling Spear", "Hit: 9 (1d10 + 4) Piercing damage, and the target is impaled. While impaled, the creature has the Restrained condition and takes 2 (1d4) Piercing damage at the start of each of its turns.");
    expect(e.effects).toMatchObject([{ statuses: ["Restrained"], activityTypesMatch: ["attack"], options: { expiry: null, durationSeconds: null } }]);
  });

  it("moves an impaled creature's turn-start damage off the spear holder's turn", async () => {
    const e = feature(ImpalingSpear, "Impaling Spear", "Hit: 9 (1d10 + 4) Piercing damage, and the target is impaled. While impaled, the creature has the Restrained condition and takes 2 (1d4) Piercing damage at the start of each of its turns.");
    e.document = { system: { activities: { a: { type: "attack", activation: { type: "action" } }, b: { type: "damage", activation: { type: "turnStart" }, range: { value: 60, units: "ft" } } } }, effects: [] };
    await e.cleanup();
    expect(e.document.system.activities.a.activation.type).toBe("action");
    expect(e.document.system.activities.b.activation).toMatchObject({ type: "special", condition: expect.stringContaining("impaled creature's turns") });
    expect(e.document.system.activities.b.range).toMatchObject({ units: "spec", special: "The impaled creature" });
  });

  it("curses a spear's target", () => {
    const e = feature(HauntersSpear, "Haunter's Spear", "Hit: 9 (2d8) Piercing damage. Additionally, the target is cursed by the nightmare if it isn't already.");
    expect(e.effects).toMatchObject([{ statuses: ["Cursed"], activityTypesMatch: ["attack"] }]);
  });

  it("splits a shape-shift from the save when it reverts, with the save's minute", async () => {
    const e = feature(MothersVisage, "Mother's Visage", "The test hag shape-shifts for 4 hours. When the hag reverts to her true form, each creature in a 20-foot Emanation is subjected to the following effect. Wisdom Saving Throw: DC 12. Failure: The target has the Frightened condition for 2 minutes.");
    expect(e.activity).toMatchObject({ name: "Revert to True Form", activationType: "special", noConsumeTargets: true });
    expect(e.additionalActivities[0]).toMatchObject({ init: { name: "Mother's Visage", type: "utility" }, overrides: { activationType: "bonus", addItemConsume: true } });
    e.document = { system: { activities: {} }, effects: [{ statuses: ["frightened"], duration: { value: 14400, units: "seconds" } }] };
    await e.cleanup();
    expect(e.document.effects[0].duration).toMatchObject({ value: 120, units: "seconds" });
  });

  it("keeps a possession's Incapacitated until it ends, then stuns", () => {
    const e = feature(MindSwap, "Mind Swap", "Failure: The target is possessed and has the Incapacitated condition. The possession lasts until the yithian leaves. When the possession ends, the test thing returns to its body. The target is Stunned for 2 minutes by the memories.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.additionalActivities[0].init).toEqual({ name: "Possession Ends", type: "utility" });
    expect(e.effects).toMatchObject([
      { statuses: ["Incapacitated"], activityTypesMatch: ["save"], options: { expiry: null, durationSeconds: null } },
      { statuses: ["Stunned"], activityMatch: "Possession Ends", options: { durationSeconds: 120 } },
    ]);
  });

  it("gives a holder's own saves against a condition Disadvantage", () => {
    const text = "Weak Will. The test blob has Disadvantage on saving throws to avoid or end the Frightened condition.";
    expect(ConditionSaveDisadvantage.matches(text)).toBe(true);
    expect(ConditionSaveDisadvantage.matches("Creatures other than the test dragon have Disadvantage on saving throws to avoid or end the Frightened condition.")).toBe(false);
    expect(ConditionSaveDisadvantage.matches("Hit: 5 (1d10) Psychic damage. The target has Disadvantage on saving throws to avoid or end the Frightened condition until the end of its next turn.")).toBe(false);
    expect(ConditionSaveDisadvantage.matches("It has Disadvantage on saving throws to end the Charmed condition.")).toBe(false);
    const e = feature(ConditionSaveDisadvantage as never, "Weak Will", text) as unknown as ConditionSaveDisadvantage;
    expect(e.effects).toMatchObject([{ ac5eChanges: [{ key: "flags.automated-conditions-5e.save.disadvantage", value: "riderStatuses.frightened" }] }]);
  });
});

describe("D&D Beyond Drops monster enrichers", () => {
  it("ends a self-inflicted Incapacitated at the end of the monster's own turn", async () => {
    const e = feature(AversionToWind, "Aversion to Wind", "If the test cloud starts its turn within a strong wind, it makes a DC 10 Constitution saving throw. On a failed save, the test cloud has the Incapacitated condition until the end of its turn.");
    e.document = { system: { activities: {} }, effects: [{ name: "Status: Incapacitated", statuses: ["incapacitated"], duration: {} }] };
    await e.cleanup();
    expect(e.document.effects[0].duration).toMatchObject({ expiry: "turnEnd" });
    expect(e.activity).toMatchObject({ targetType: "self", data: { range: { units: "self" }, target: { affects: { type: "self" } } } });
  });

  it("tells the GM when the elemental's fire aversion switches its aura off", () => {
    const e = feature(IcePiercingForm, "Piercing Form", "At the start of each of its turns, the test elemental deals 5 (1d10) Piercing damage to any creature within 5 feet of it.");
    expect(e.activity).toMatchObject({ name: "Aura Damage", activationType: "turnStart" });
    expect(e.activity?.activationCondition).toMatch(/Skip it on the elemental's next turn after it takes Fire damage/);
  });

  it("gives a chosen ward its saving throw bonus", () => {
    const e = feature(WardingBond, "Warding Bond", "The test guardian can choose one creature it can see within 20 feet to become its ward. While the guardian is within 15 feet of this ward, the ward gains a +2 bonus to saving throws.");
    expect(e.activity).toMatchObject({ targetType: "creature", targetCount: "1", rangeValue: 20 });
    expect(e.effects).toMatchObject([
      { name: "Warding Bond: Ward", ac5eNever: true, options: { expiry: null }, changes: [{ key: "save", value: "2" }] },
      { name: "Warding Bond: Ward", ac5eOnly: true, ac5eChanges: [{ key: "flags.automated-conditions-5e.save.bonus", value: "bonus=2; checkDistance(tokenId, effectOriginTokenId) <= 15" }] },
    ]);
  });
});

describe("Cast Failed Save", () => {
  const cast = (text: string, spells: string[]) => feature(CastFailedSave, "Test Hex", text, {
    getOtherCastSpells: () => spells.map((name) => ({ name })),
  });

  it("carries the condition a failed save against the cast spell adds on a utility", () => {
    const e = cast("The test witch uses Spellcasting to cast Slow, and if the target fails its saving throw, the target also has the Blinded condition until the end of its next turn.", ["Slow"]);
    expect(e.clearAutoEffects).toBe(true);
    const [utility] = e.additionalActivities;
    expect(utility.init).toMatchObject({ name: "Failed Save: Blinded", type: "utility" });
    expect(utility.build).toMatchObject({ activationOverride: { type: "special", condition: "The target fails its saving throw against Slow." } });
    expect(utility.overrides).toMatchObject({ noeffect: false });
    expect(e.effects).toMatchObject([{ name: "Test Hex: Blinded", activityMatch: "Failed Save: Blinded", statuses: ["Blinded"], options: { expiry: "targetEnd" } }]);
  });

  it("reads 'it is cursed' and describes what follows", () => {
    const e = cast("The test witch casts Counterspell, using the same spellcasting ability as Spellcasting. If the target fails its saving throw, it is cursed until the end of its next turn. The cursed target hiccups.", ["Counterspell"]);
    expect(e.effects).toMatchObject([{ statuses: ["Cursed"], options: { description: "It is cursed until the end of its next turn. The cursed target hiccups." } }]);
  });

  it("reads 'it has the X condition' and leaves the monster's own limit out of the description", () => {
    const e = cast("The test witch casts Counterspell, using the same spellcasting ability as Spellcasting. If the target fails its saving throw, it has the Restrained condition until the end of its next turn. The test witch can't take this action again until the start of its next turn.", ["Counterspell"]);
    expect(e.effects).toMatchObject([{ statuses: ["Restrained"], options: { expiry: "targetEnd", description: "It has the Restrained condition until the end of its next turn." } }]);
  });

  it("changes nothing without a cast or without the failed-save wording", () => {
    expect(cast("If the target fails its saving throw, it is cursed until the end of its next turn.", []).additionalActivities).toEqual([]);
    const plain = cast("The test witch casts Counterspell, using the same spellcasting ability as Spellcasting.", ["Counterspell"]);
    expect(plain.additionalActivities).toEqual([]);
    expect(plain.effects).toEqual([]);
    expect(plain.clearAutoEffects).toBe(false);
  });
});

describe("Forgotten Realms: Adventures in Faerûn monster enrichers", () => {
  it("rolls an owner-turn-end aura save at the end of the monster's turn", () => {
    const e = feature(CullingAura, "Culling Aura", "The test husk hums. Wisdom Saving Throw: DC 9, each Bloodied creature in a 20-foot Emanation originating from the test husk at the end of the test husk's turn. Failure: 2 (1d4) Psychic damage.");
    expect(e.activity).toMatchObject({ activationType: "turnEnd", data: { target: { affects: { type: "creature" } } } });
    expect(feature(CullingAura, "Culling Aura", "Each creature in a 20-foot Emanation takes 5 Necrotic damage.").activity).toBeNull();
  });

  it("rolls a staged save's later damage from a cost-free repeat save", () => {
    const e = feature(DeathlyGrasp, "Deathly Grasp", "Strength Saving Throw: DC 11, every creature the test kelp can reach. First Failure: 13 (2d12) Force damage, and the kelp wraps the target, which is Restrained; it saves again after each of its turns, escaping on a success. Subsequent Failures: 10 (3d6) Necrotic damage as the kelp feeds.");
    expect(e.activity).toMatchObject({ primaryOnly: true, data: { damage: { parts: [{ number: 2, denomination: 12, types: ["force"] }] } } });
    const [repeat] = e.additionalActivities;
    expect(repeat.init).toMatchObject({ name: "Repeat Save", type: "save" });
    expect(repeat.build).toMatchObject({ generateSave: true, activationOverride: { type: "special" }, onSave: "none", damageParts: [{ number: 3, denomination: 6, types: ["necrotic"] }] });
    expect(repeat.overrides).toMatchObject({ noConsumeTargets: true });
  });

  it("links a hit's Poisoned to the attack and the curse to the save", () => {
    const e = feature(WerewyvernStinger, "Stinger", "Hit: 4 (1d8) Cold damage; the target has the Poisoned condition until the start of the werewyvern's next turn. A test save follows for an elf. Failure: The target is cursed.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([
      { name: "Status: Poisoned", statuses: ["Poisoned"], activityTypesMatch: ["attack"], options: { expiry: "sourceStart" } },
      { name: "Status: Cursed", statuses: ["Cursed"], activityTypesMatch: ["save"] },
    ]);
  });
});

describe("Lairs of Etharis monster enrichers", () => {
  const plain = <T>(Enricher: new (options: ConstructorParameters<typeof DamageAura>[0]) => T, name: string, text = "") =>
    makeEnricherData(Enricher, { name, actions: null, ddbParser: { strippedHtml: text, actionData: { damageParts: [] } } });

  it("makes the unread 'DC13' save a Wisdom save for half damage", () => {
    const e = plain(SilenceTheLiving, "Silence the Living");
    expect(e.type).toBe("save");
    expect(e.activity).toMatchObject({ data: { save: { ability: ["wis"], dc: { calculation: "", formula: "13" } }, damage: { onSave: "half" }, target: { affects: { type: "creature", count: "1" } } } });
  });

  it("makes the unread doubled 'Attack:' a +4 ranged weapon attack", () => {
    const e = plain(WebWhip, "Web Whip");
    expect(e.type).toBe("attack");
    expect(e.activity).toMatchObject({ data: { attack: { bonus: "4", flat: true, type: { value: "ranged", classification: "weapon" } }, target: { affects: { type: "creatureOrObject", count: "1" } } } });
  });

  it("adds the fire dice the unparenthesised total hides beside the radiant dice", () => {
    expect(plain(BlazingRadiance, "Blazing Radiance").activity).toMatchObject({
      data: { damage: { onSave: "half", parts: [{ number: 10, denomination: 6, types: ["fire"] }, { number: 10, denomination: 6, types: ["radiant"] }] } },
    });
  });

  it("puts the 19-20 critical range on the bite alone", () => {
    expect(plain(CorpsejawBite, "Bite").activity).toMatchObject({ data: { attack: { critical: { threshold: 19 } } } });
  });

  it("adds native initiative Advantage beside the condition save Advantage", () => {
    const e = plain(Instinctive, "Instinctive", "When the bell rings, the test gnoll has advantage on initiative rolls and saving throws against being blinded or deafened.");
    const effects = e.effects;
    expect(effects).toHaveLength(2);
    expect(effects[0]).toMatchObject({ ac5eOnly: true });
    expect(JSON.stringify(effects[0].ac5eChanges)).toContain("riderStatuses.blinded");
    expect(effects[1]).toMatchObject({ name: "Instinctive: Initiative", options: { transfer: true } });
    expect(effects[1].changes?.map((change) => change.key)).toEqual(["system.attributes.init.roll.mode"]);
  });

  it("makes the bone armor a ten-minute Bonus Action self effect", () => {
    const e = plain(BoneArmor, "Bone Armor (1/Day)");
    expect(e.activity).toMatchObject({ activationType: "bonus", targetSelf: true, data: { duration: { value: "10", units: "minute" } } });
    expect(e.effects[0]).toMatchObject({ name: "Bone Armor", options: { durationSeconds: 600 } });
    expect(e.effects[0].changes?.map((change) => change.key)).toEqual(["system.abilities.wis.save.roll.mode", "system.skills.itm.roll.mode"]);
  });

  it("gives an ally the 'temporary hp' and the reckless rage effect", () => {
    const e = plain(BloodyInspiration, "Bloody Inspiration", "As a bonus action, the test chief inspires an ally. These followers gain 5 temporary hp and resistance.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ name: "Temporary Hit Points", data: { healing: { bonus: "5", types: ["temphp"] }, duration: { value: "1", units: "minute" }, target: { affects: { type: "ally", count: "1" } } } });
    expect(e.effects[0]).toMatchObject({ activityMatch: "Temporary Hit Points", options: { durationSeconds: 60 } });
    expect(e.effects[0].changes?.map((change) => change.key)).toEqual(["system.traits.dr.value", "system.traits.dr.value", "system.traits.dr.value", "system.traits.dv.value", "attack"]);
    expect(JSON.stringify(e.effects[0].ac5eChanges)).toContain("grants.attack.advantage");
    const none = plain(BloodyInspiration, "Bloody Inspiration", "The test chief inspires an ally.");
    expect(none.activity).toBeNull();
    expect(none.effects).toEqual([]);
  });

  it("adds the Prone the misprinted save drops to the charge's Special save", () => {
    const e = makeEnricherData(UnrelentingCharge, {
      name: "Unrelenting Charge",
      actions: null,
      ddbParser: { strippedHtml: "If the test ox moves at least 20 feet straight toward a creature and then hits it with a horn attack on the same turn, that target must make a DC 9 Strength save.", actionData: { damageParts: [] }, isSave: true },
    });
    expect(e.activity).toMatchObject({ activationType: "special" });
    expect(e.effects).toEqual([{ name: "Status: Prone", statuses: ["Prone"] }]);
  });

  it("clears the curse's damage from the death save", () => {
    const e = plain(AccursedDeath, "Accursed Death");
    expect(e.activity).toMatchObject({ primaryOnly: true, data: { damage: { parts: [] } } });
    const [curse, reduction] = e.additionalActivities;
    expect(curse.init).toEqual({ name: "Curse Damage", id: "ddbCurseDamage01", type: "damage" });
    expect(curse.build).toMatchObject({ generateDamage: true, damageParts: [{ number: 3, denomination: 6, types: ["necrotic"] }], activationOverride: { type: "special" } });
    expect(reduction.init).toEqual({ name: "Hit Point Maximum Reduction", id: "ddbCurseMaxHp001", type: "damage" });
    expect(reduction.build).toMatchObject({ damageParts: [{ types: ["maximum"], custom: { enabled: true, formula: "0" } }] });
    expect(e.additionalActivities.map((extra) => extra.init?.id?.length)).toEqual([16, 16]);
    expect(curse.overrides).toMatchObject({ noeffect: false });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([
      { name: "Status: Poisoned", statuses: ["Poisoned"], activityTypesMatch: ["save"] },
      { name: "Accursed Death: Cursed", activityMatch: "Curse Damage" },
    ]);
    expect(e.effects[1].changes?.map((change) => change.key)).toEqual(["system.traits.di.value"]);
  });

  it("moves the repeat failures' damage off the first save", () => {
    const e = plain(TemptingCall, "Tempting Call");
    expect(e.activity).toMatchObject({ primaryOnly: true, data: { damage: { parts: [] }, range: { units: "ft", value: 30 }, target: { affects: { type: "creature", count: "1" } } } });
    const [repeat] = e.additionalActivities;
    expect(repeat.init).toEqual({ name: "Repeat Failure Damage", id: "ddbTemptRepeat01", type: "damage" });
    expect(repeat.build).toMatchObject({ damageParts: [{ number: 2, denomination: 8, types: ["psychic"] }], activationOverride: { type: "special" } });
  });

  it("halves the misprinted save's damage on a success", () => {
    expect(plain(AnnihilationField, "Annihilation Field").activity).toEqual({ data: { damage: { onSave: "half" } } });
  });
});

describe("Dungeons of Drakkenheim monster enrichers", () => {
  const plain = <T>(Enricher: new (options: ConstructorParameters<typeof DamageAura>[0]) => T, name: string, text = "") =>
    makeEnricherData(Enricher, { name, actions: null, ddbParser: { strippedHtml: text, actionData: { damageParts: [] } } });

  it("deals the ammunition's extra damage whatever the save", () => {
    expect(plain(ContaminatedAmmunition, "Contaminated Ammunition").activity).toEqual({ data: { damage: { onSave: "full" } } });
  });

  it("makes the pollen cloud a 30-foot area around the blossom", () => {
    const e = plain(HypnoticPollen, "Hypnotic Pollen", "Each creature in the cloud is charmed for 1 minute.");
    expect(e.activity).toMatchObject({
      data: { range: { units: "self" }, target: { affects: { type: "creature", count: "" }, template: { type: "radius", size: "30", units: "ft" } } },
    });
    expect(e.clearAutoEffects).toBe(false);
    expect(e.effects).toEqual([]);
  });

  it("rebuilds the pollen's charm to end on damage where the text says so", () => {
    const e = plain(HypnoticPollen, "Hypnotic Pollen", "Each creature in the cloud is charmed for 1 minute. The effect ends for it if it takes any damage.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{
      statuses: ["Charmed", "Incapacitated"],
      activityTypesMatch: ["save"],
      daeSpecialDurations: ["isDamaged"],
      options: { durationSeconds: 60 },
    }]);
  });

  it("puts the 60-foot light on the attack Disadvantage effect", () => {
    const e = plain(DazzlingIllumination, "Dazzling Illumination", "The test lamp glows and causes attack rolls against it to have disadvantage. If it is hit by an attack, this trait is disrupted until the end of its next turn. This trait is also disrupted while the lamp is incapacitated or has a speed of 0.");
    expect(e.effects).toHaveLength(1);
    const [effect] = e.effects;
    expect(effect.options).toMatchObject({ transfer: true });
    expect(effect.options?.description).toContain("Disable this effect by hand");
    const ac5e = JSON.stringify(effect.ac5eChanges);
    expect(ac5e).toContain("grants.attack.disadvantage");
    expect(ac5e).toContain("!opponentActor.statuses.incapacitated");
    expect(ac5e).toContain("opponentActor.canMove");
    expect(effect.changes?.map((change) => change.key)).toEqual(["token.light.color", "token.light.alpha", "token.light.bright", "token.light.dim"]);
    expect(effect.changes?.slice(2).map((change) => change.value)).toEqual(["60", "60"]);
  });

  it("makes the reaction a 60-foot teleport that leaves the thief invisible for a minute", () => {
    const e = plain(Misdirection, "Misdirection", "When it would take damage, the test thief becomes invisible and teleports 60 feet to an unoccupied space it can see.");
    expect(e.type).toBe("teleport");
    expect(e.activity).toMatchObject({ activationCondition: "When it would take damage", data: { range: { value: "60", units: "ft" } } });
    expect(plain(Misdirection, "Misdirection", "The test thief becomes invisible and teleports 60 feet to an unoccupied space it can see.").activity)
      .not.toHaveProperty("activationCondition");
    expect(e.effects.at(-1)).toMatchObject({
      name: "Misdirection: Invisible",
      statuses: ["Invisible"],
      activityTypesMatch: ["teleport"],
      options: { durationSeconds: 60 },
      daeSpecialDurations: ["1Attack", "1Spell"],
    });
  });

  it("gives the dreg Advantage on Perception", () => {
    const [effect] = plain(SpectralVision, "Spectral Vision").effects;
    expect(effect).toMatchObject({ name: "Spectral Vision", options: { transfer: true } });
    expect(effect.changes?.map((change) => change.key)).toEqual(["system.skills.prc.roll.mode"]);
  });

  it("ends the wail's Incapacitated at the end of the witch's next turn", () => {
    const e = plain(PsychicWail, "Psychic Wail");
    expect(e.activity).toMatchObject({ data: { range: { units: "self" }, target: { affects: { type: "creature", count: "" } } } });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toEqual([{ name: "Status: Incapacitated", statuses: ["Incapacitated"], options: { expiry: "sourceEnd" } }]);
  });

  it("summons up to six Shadows within 60 feet for a minute", () => {
    const e = plain(SummonShadows, "Summon Shadows.", "The test reaper targets up to six corpses within 60 feet of it. Each spirit rises as a shadow.");
    expect(e.type).toBe("summon");
    expect(e.activity).toMatchObject({ data: { range: { override: true, value: "60", units: "ft" }, duration: { override: true, value: "1", units: "minute" } } });
    expect(e.creatures).toEqual([{ name: "Shadow", count: "6", label: "Shadow (up to 6)" }]);
  });
});

describe("Humblewood monster enrichers", () => {
  const plain = <T>(Enricher: new (options: ConstructorParameters<typeof DamageAura>[0]) => T, name: string, text = "") =>
    makeEnricherData(Enricher, { name, actions: null, ddbParser: { strippedHtml: text, actionData: { damageParts: [] } } });

  it("reads the plural 'gain' temporary hit points for four creatures, and the turn-start renewal", () => {
    const e = plain(ArdeasVigor, "Ardea's Vigor", "The test priest and three friends nearby gain 5 (2d4) temporary hit points. Each of them then gains 3 temporary hit points at the start of each of their turns.");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({
      name: "Temporary Hit Points",
      data: { healing: { number: 2, denomination: 4, types: ["temphp"] }, target: { affects: { type: "creature", count: "4" } } },
    });
    const [renewal] = e.additionalActivities;
    expect(renewal.init).toEqual({ name: "Renewed Vigor", id: "ddbArdeaVigor001", type: "heal" });
    expect(renewal.init?.id).toHaveLength(16);
    expect(renewal.build).toMatchObject({ generateHealing: true, healingPart: { bonus: "3", types: ["temphp"] }, activationOverride: { type: "special" } });
    expect(plain(ArdeasVigor, "Ardea's Vigor", "The test priest gain 5 (2d4) temporary hit points.").additionalActivities).toEqual([]);
  });

  it("places the rockslide and the magma as 15-foot spheres", () => {
    for (const e of [plain(CallAvalanche, "Call Avalanche"), plain(MagmaThrow, "Magma Throw")]) {
      expect(e.activity).toMatchObject({ data: { target: { affects: { type: "creature", count: "" }, template: { type: "sphere", size: "15", units: "ft" } } } });
    }
    expect(plain(CallAvalanche, "Call Avalanche").activity).toMatchObject({ activationCondition: "In mountainous terrain" });
  });

  it("makes the burning plant life a 1d4 self heal, not damage", () => {
    const e = plain(FuelForTheFire, "Fuel for the Fire");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({
      activationType: "special",
      data: { healing: { number: 1, denomination: 4, types: ["healing"] }, range: { units: "self" }, target: { affects: { type: "self" } } },
    });
  });

  it("deals 1d4 acid to the one creature that fails the slime's save", () => {
    expect(plain(Caustic, "Caustic").activity).toMatchObject({
      noTemplate: true,
      data: { damage: { onSave: "none", parts: [{ number: 1, denomination: 4, types: ["acid"] }] }, target: { affects: { type: "creature", count: "1" } } },
    });
  });

  it("makes the keen eye a Perception check on the tracker, whatever else the text runs into", () => {
    const e = plain(ReyasKeenEye, "Reya's Keen Eye", "The test owl can make Wisdom (Perception) checks as a bonus action. Spellcasting. It makes a Charisma (Deception) check first.");
    expect(e.type).toBe("check");
    expect(e.activity).toMatchObject({ targetSelf: true, data: { check: { ability: "wis", associated: ["prc"] } } });
  });

  it("makes the ash burrow a disabled Stealth and AC toggle", () => {
    const [effect] = plain(AshCover, "Ash Cover").effects;
    expect(effect.options).toMatchObject({ transfer: true, disabled: true });
    expect(effect.changes).toEqual([
      ChangeHelper.advantageSkillChange("ste"),
      ChangeHelper.unsignedAddChange("4", 20, "system.attributes.ac.bonus"),
    ]);
  });
});

describe("Tome of Beasts monster enrichers", () => {
  const plain = <T>(Enricher: new (options: ConstructorParameters<typeof DamageAura>[0]) => T, name: string, text = "") =>
    makeEnricherData(Enricher, { name, actions: null, ddbParser: { strippedHtml: text, actionData: { damageParts: [] } } });

  it("makes a failed gaze save vulnerable to all damage until the end of the creature's next turn", () => {
    const [effect] = plain(AgonizingGaze, "Agonizing Gaze").effects;
    expect(effect.options).toMatchObject({ expiry: "targetEnd" });
    expect(effect.changes).toEqual([ChangeHelper.damageVulnerabilityChange("ALL")]);
  });

  it("gives Advantage against flying targets through AC5e only", () => {
    const [effect] = plain(AirHatred, "Air Hatred").effects;
    expect(effect.options).toMatchObject({ transfer: true });
    expect(effect.changes).toBeUndefined();
    expect(effect.ac5eChanges).toEqual([ChangeHelper.ac5eChange("opponentActor.statuses.flying", 20, "flags.automated-conditions-5e.attack.advantage")]);
  });

  it("makes the snowy terrain senses a disabled Stealth and Perception toggle", () => {
    const [effect] = plain(ArcticHunter, "Arctic Hunter").effects;
    expect(effect.options).toMatchObject({ transfer: true, disabled: true });
    expect(effect.changes).toEqual([ChangeHelper.advantageSkillChange("ste"), ChangeHelper.advantageSkillChange("prc")]);
  });

  it("gives allies in a 30-foot emanation Advantage on weapon attacks and ability checks", () => {
    const e = plain(AuraOfValor, "Aura of Valor");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({
      targetType: "ally",
      data: { range: { units: "self" }, target: { affects: { type: "ally" }, template: { type: "radius", size: "30", units: "ft" } }, behaviors: [{ type: "applyActiveEffect" }] },
    });
    const [effect] = e.effects;
    expect(effect.standalone).toBe(true);
    expect(effect.changes).toEqual([
      ChangeHelper.ruleAdvantageChange("attack", { conditions: [ChangeHelper.WEAPON_ATTACK_FILTER] }),
      ChangeHelper.ruleAdvantageChange("check"),
    ]);
  });

  it("gives the alchemist's typeless damage the five Apothecary types", () => {
    const types = ["acid", "cold", "fire", "lightning", "poison"];
    const bolt = plain(AlchemicalBolt, "Alchemical Bolt", "Ranged Spell Attack: +5 to hit, range 60 ft., one target. Hit: 9 (2d6 + 2) damage of the type determined by Apothecary.");
    expect(bolt.override).toEqual({ data: { "system.damage.base.types": types } });
    const dagger = plain(AlchemicalDagger, "Alchemical Dagger", "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 4 (1d4 + 2) piercing damage plus 3 (1d6) damage of the type determined by Apothecary.");
    expect(dagger.activity).toMatchObject({ removeDamageParts: true, damageParts: [{ number: 1, denomination: 6, types }] });
    expect(plain(AlchemicalBolt, "Alchemical Bolt", "Hit: 9 (2d6 + 2) fire damage.").override).toBeNull();
  });

  it("raises the touched corpse as a Skeleton or a Zombie", () => {
    const e = plain(AnimatingWorms, "Animating Worms", "The test priest touches a corpse.");
    expect(e.type).toBe("summon");
    expect(e.creatures).toEqual([{ name: "Skeleton", count: "1" }, { name: "Zombie", count: "1" }]);
    expect(e.activity).toMatchObject({ data: { range: { override: true, value: "5", units: "ft" } } });
  });

  it("gives each melody its own effect, timed to the target's next turn or 10 minutes", () => {
    const e = plain(AlienPiping, "Alien Piping");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.activity).toEqual({ data: { midiProperties: { chooseEffects: true } } });
    expect(e.effects.map((effect) => [effect.name, effect.statuses ?? [], effect.options?.expiry ?? effect.options?.durationSeconds])).toEqual([
      ["Capering", [], "targetEnd"],
      ["Captivating", ["Charmed"], "targetEnd"],
      ["Disorienting", ["Incapacitated"], "targetEnd"],
      ["Drowsy", ["Unconscious"], 600],
      ["Haunting", ["Frightened"], "targetEnd"],
    ]);
    expect(e.effects[0].changes).toEqual([ChangeHelper.disadvantageAttackChange(), ChangeHelper.disadvantageAbilitySaveChange("dex")]);
  });

  it("lets the glaive deal piercing or slashing base damage", () => {
    expect(plain(AntlerGlaive, "Antler Glaive").override).toEqual({ data: { "system.damage.base.types": ["piercing", "slashing"] } });
  });

  it("gives the breath burst the five Breath Born damage types", () => {
    const e = plain(BurstOfBreath, "Burst of Breath", "A creature that hits the test husk takes 2 (1d4) damage of the type noted in its Breath Born trait.");
    expect(e.activity).toMatchObject({ removeDamageParts: true, damageParts: [{ number: 1, denomination: 4, types: ["acid", "cold", "fire", "lightning", "poison"] }] });
    expect(plain(BurstOfBreath, "Burst of Breath", "A creature that hits it takes 2 (1d4) fire damage.").activity).toBeNull();
  });

  it("gives Advantage on attacks below 30 hit points", () => {
    const [effect] = plain(BattleFrenzy, "Battle Frenzy").effects;
    expect(effect.options).toMatchObject({ transfer: true });
    expect(effect.changes).toEqual([ChangeHelper.ruleAdvantageChange("attack", { conditions: [{ k: "attributes.hp.value", o: "lt", v: 30 }] })]);
  });

  it("makes the ridden immunities a disabled toggle", () => {
    const [effect] = plain(BredToTheSaddle, "Bred to the Saddle").effects;
    expect(effect.options).toMatchObject({ transfer: true, disabled: true });
    expect(effect.changes).toEqual([ChangeHelper.conditionImmunityChange("charmed"), ChangeHelper.conditionImmunityChange("frightened")]);
  });

  it("burns creatures in the searing bright light at the start of its turn, and sheds that light", () => {
    const e = plain(BlisteringRadiance, "Blistering Radiance", "The test demon sheds searing, bright light in a 20-foot radius and dim light for an additional 20 feet. At the start of each of the test demon's turns, each creature in the bright light takes 5 (2d4) radiant damage.");
    expect(e.type).toBe("damage");
    expect(e.aura).toMatchObject({ radius: "20", edge: "start", parts: [{ number: 2, denomination: 4, types: ["radiant"] }] });
    const light = e.effects.find((effect) => effect.name === "Blistering Radiance");
    expect(light?.options).toMatchObject({ transfer: true });
    expect(Object.fromEntries((light?.changes ?? []).map((change) => [change.key, change.value]))).toMatchObject({ "token.light.bright": "20", "token.light.dim": "40" });
    expect(plain(BlisteringRadiance, "Blistering Radiance", "The test demon glows.").aura).toBeNull();
  });

  it("makes the golem's boiler save its own, only when it starts its turn wet", () => {
    expect(plain(BoilerWeakness, "Boiler Weakness").activity).toMatchObject({ targetSelf: true, rangeSelf: true, noTemplate: true, activationType: "special" });
  });

  it("centres the breath-stealing area on the ushabti with chosen targets", () => {
    expect(plain(BreathStealingPresence, "Breath-Stealing Presence").activity).toEqual({ rangeSelf: true, targetChoice: true });
  });

  it("forms a Swarm of Rats for a minute", () => {
    const e = plain(ArcaneDoubling, "Arcane Doubling", "The test rat copies itself.");
    expect(e.type).toBe("summon");
    expect(e.creatures).toEqual([{ name: "Swarm of Rats", count: "1" }]);
    expect(e.activity).toMatchObject({ data: { duration: { override: true, value: "1", units: "minute" } } });
    expect(e.activity.data).not.toHaveProperty("range");
  });

  it("gives the herald temporary hit points entered as the situational bonus", () => {
    const [extra] = plain(CallBlood, "Call Blood", "The test herald then gains temporary hit points;temporary hp equal to the single highest amount of necrotic damage dealt.").additionalActivities;
    expect(extra.init).toEqual({ name: "Temporary Hit Points", id: "ddbCallBloodTmp1", type: "heal" });
    expect(extra.build).toMatchObject({ healingPart: { types: ["temphp"], custom: { enabled: true, formula: "0" } }, targetOverride: { affects: { type: "self" } }, activationOverride: { type: "special" } });
    expect(plain(CallBlood, "Call Blood", "The vampire regains hp equal to half the damage dealt.").additionalActivities).toEqual([]);
  });

  it("makes the conditional compulsion save a special activation", () => {
    expect(plain(CarnivorousCompulsion, "Carnivorous Compulsion").activity).toMatchObject({ data: { activation: { type: "special" }, range: { units: "self" }, target: { affects: { type: "self" } } } });
  });

  it("adds death save Disadvantage to the breath's Poisoned", () => {
    const e = plain(CarrionBreath, "Carrion Breath");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ statuses: ["Poisoned"], options: { durationSeconds: 60 }, changes: [ChangeHelper.disadvantageDeathSaveChange()] }]);
  });

  it("offers Odin's Strength to allies and Valkyries' Mercy as a heal on the same use", () => {
    const e = plain(CelestialBlessing, "Celestial Blessing");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Odin's Strength", targetType: "ally", data: { range: { units: "ft", value: 60 } } });
    const [mercy] = e.additionalActivities;
    expect(mercy.init).toEqual({ name: "Valkyries' Mercy", id: "ddbValkyrieMercy", type: "heal" });
    expect(mercy.build).toMatchObject({ healingPart: { number: 3, denomination: 8, types: ["healing"] }, consumptionOverride: { targets: [{ type: "itemUses", value: "1" }] }, targetOverride: { affects: { type: "ally", count: "1" } } });
    expect(e.effects[0].changes).toEqual([
      ChangeHelper.ruleBonusChange("damage", "1d8[radiant]", { conditions: [ChangeHelper.WEAPON_ATTACK_FILTER] }),
      ChangeHelper.ruleBonusChange("attack", "1d6"),
    ]);
  });

  it("rolls the mutation at turn start and builds each mutation from its own text", () => {
    const e = plain(ChaosMutations, "Chaos Mutations", "At the start of each of its turns, the test boar mutates. Acid Boils. The next creature that hits the test boar with a melee attack takes 2 (1d4) acid damage. Acid Saliva. Its next melee hit deals an extra 2 (1d4) acid damage. Extra Eyes. It has advantage on the next attack roll it makes. Extra Hooves. The test boar's speed increases by 5 feet. Second Heart. The test boar gains 5 2d4 temporary hp. Toughened Hide. It has resistance to bludgeoning, piercing, or slashing damage.");
    expect(e.activity).toMatchObject({ activationType: "turnStart", data: { roll: { formula: "1d6" }, midiProperties: { chooseEffects: true } } });
    expect(e.additionalActivities.map((extra) => [extra.init?.name, extra.init?.id])).toEqual([
      ["Second Heart", "ddbChaosSecHeart"], ["Acid Boils", "ddbChaosAcidBoil"], ["Acid Saliva", "ddbChaosAcidSali"],
    ]);
    expect(e.additionalActivities[0].build).toMatchObject({ healingPart: { number: 2, denomination: 4, types: ["temphp"] } });
    expect(e.additionalActivities[1].build).toMatchObject({ damageParts: [{ number: 1, denomination: 4, types: ["acid"] }], rangeOverride: { units: "ft", value: 5 } });
    expect(e.additionalActivities[1].build).toMatchObject({ allowCritical: false });
    expect(e.additionalActivities[2].build).toMatchObject({ rangeOverride: { units: "spec" }, allowCritical: true });
    expect(e.effects.map((effect) => effect.name)).toEqual([
      "Chaos Mutations: Extra Eyes", "Chaos Mutations: Extra Hooves", "Chaos Mutations: Toughened Hide (Bludgeoning)",
      "Chaos Mutations: Toughened Hide (Piercing)", "Chaos Mutations: Toughened Hide (Slashing)",
    ]);
    expect(e.effects[1].changes).toEqual([ChangeHelper.movementBonusChange("5")]);
    expect(e.effects.every((effect) => effect.options?.expiry === "sourceStart")).toBe(true);
  });

  it("gives one Giant the next attack's Advantage and the next attack against it Disadvantage", () => {
    const e = plain(ChieftainsCommand, "Chieftain's Command");
    expect(e.activity).toMatchObject({ noTemplate: true, data: { range: { value: 30 }, target: { affects: { type: "creature", count: "1", special: "One Giant the chieftain can see" } } } });
    expect(e.effects.map((effect) => [effect.name, effect.options?.expiry, effect.daeSpecialDurations])).toEqual([
      ["Chieftain's Command: Advantage", "sourceStart", ["1Attack"]],
      ["Chieftain's Command: Protected", "sourceStart", ["isAttacked"]],
    ]);
  });

  it("makes the chieftain's presence a 30-foot ally emanation of charm and fear immunity", () => {
    const e = plain(ChieftainsPresence, "Chieftain's Presence");
    expect(e.activity).toMatchObject({ targetType: "ally", data: { range: { units: "self" }, target: { template: { type: "radius", size: "30" } }, behaviors: [{ type: "applyActiveEffect" }] } });
    expect(e.effects[0]).toMatchObject({ standalone: true, changes: [ChangeHelper.conditionImmunityChange("charmed"), ChangeHelper.conditionImmunityChange("frightened")] });
  });

  it("blocks healing for a minute on the failed touch save", () => {
    const [effect] = plain(ChillingTouch, "Chilling Touch", "A creature hit by the test haunt makes a DC 9 Constitution save, and on a failure it is unable to regain hp for 1 minute.").effects;
    expect(effect).toMatchObject({ activityTypesMatch: ["save"], options: { durationSeconds: 60 }, changes: [ChangeHelper.damageImmunityChange("healing", 30)] });
    expect(plain(ChillingTouch, "Chilling Touch", "Hit: 7 (2d6) cold damage.").effects).toEqual([]);
  });

  it("splits the cloud's unsaved piercing from the poison save", () => {
    const e = plain(CloakOfSwarms, "Cloak of Swarms", "Each creature that starts its turn in the cloud takes 5 (2d4) piercing damage and must succeed on a DC 15 Constitution saving throw or take 3 (1d6) poison damage and become poisoned for 1 hour.");
    expect(e.activity).toMatchObject({
      noTemplate: true,
      data: { activation: { type: "special" }, range: { value: 5 }, target: { affects: { type: "creature", count: "1" } }, damage: { onSave: "none", parts: [{ number: 1, denomination: 6, types: ["poison"] }] } },
    });
    expect(e.additionalActivities[0]).toMatchObject({ init: { name: "Swarm Damage", id: "ddbCloakSwarmDmg", type: "damage" }, build: { damageParts: [{ number: 2, denomination: 4, types: ["piercing"] }], rangeOverride: { units: "ft", value: 5 } } });
    expect(e.effects[0]).toMatchObject({ options: { transfer: true, disabled: true }, changes: [ChangeHelper.disadvantageSkillChange("ste")] });
    expect(plain(CloakOfSwarms, "Cloak of Swarms", "Each creature takes 3 (1d6) poison damage.").activity).toBeNull();
  });

  it("makes the form changes and the lunge's save special activations", () => {
    expect(plain(Coalesce, "Coalesce").activity).toMatchObject({ data: { activation: { type: "special" }, target: { affects: { type: "self" } } } });
    expect(plain(ConstrictingLunge, "Constricting Lunge").activity).toMatchObject({ data: { activation: { type: "special" } } });
  });

  it("offers tranquility or turmoil on the failed vapors save", () => {
    const e = plain(CompellingVapors, "Compelling Vapors");
    expect(e.activity).toEqual({ data: { midiProperties: { chooseEffects: true } } });
    expect(e.effects.map((effect) => [effect.name, effect.statuses ?? [], effect.options?.durationSeconds])).toEqual([
      ["Tranquility", ["Charmed"], 60], ["Turmoil", [], 60],
    ]);
  });

  it("makes a creature attracting lightning easier to hit and worse at saving against lightning under AC5e", () => {
    const [effect] = plain(ContagiousLightning, "Contagious Lightning").effects;
    expect(effect).toMatchObject({ name: "Attract Lightning", options: { durationSeconds: 60 } });
    expect(effect.ac5eChanges).toEqual([
      ChangeHelper.ac5eChange("damageTypes.lightning", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
      ChangeHelper.ac5eChange("damageTypes.lightning", 20, "flags.automated-conditions-5e.save.disadvantage"),
    ]);
  });

  it("rolls the monolith's extra die as cold or fire, and paralyzes on the fey court save", async () => {
    const text = "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 9 (2d6 + 2) slashing damage plus 4 (1d8) cold damage or fire damage (the test knight's choice). If the target is within a fey court or castle, the target must succeed on a DC 12 Charisma saving throw or become invisible, silent, and paralyzed for 1 minute.";
    const sword = plain(MonolithGreatsword, "Greatsword", text);
    expect(sword.activity?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 8, types: ["cold", "fire"] });
    expect(sword.clearAutoEffects).toBe(true);
    expect(sword.effects).toMatchObject([{ statuses: ["Invisible", "Paralyzed"], activityTypesMatch: ["save"], options: { durationSeconds: 60 } }]);
    // the save names its location and stays off midi-qol's run-on-every-hit path
    const built = feature(MonolithGreatsword, "Greatsword", text);
    built.document.system.activities = { attack: { _id: "attack", type: "attack" }, save: { _id: "save", type: "save" } };
    await built.cleanup();
    expect(built.activities.find((a) => a.type === "save")).toMatchObject({
      activation: { condition: "The target is within a fey court or castle" },
      midiProperties: { otherActivityCompatible: false },
    });
    expect(built.activities.find((a) => a.type === "attack")?.midiProperties).toBeUndefined();
    const slam = feature(MonolithSlam, "Slam", "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (2d6) bludgeoning damage plus 4 (1d8) cold damage or fire damage (the test knight's choice). The target must succeed on a DC 12 Charisma saving throw or be pushed 5 feet.");
    slam.document.system.activities = { save: { _id: "save", type: "save" } };
    await slam.cleanup();
    expect(slam.activities[0].activation).toBeUndefined();
    expect(slam.activities[0].midiProperties).toBeUndefined();
    expect(plain(MonolithSlam, "Slam", "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 7 (2d6) bludgeoning damage plus 4 (1d8) cold damage or fire damage (the test knight's choice).").effects).toEqual([]);
  });

  it("gives the counting demon Disadvantage on attacks and every ability check until its next turn ends", () => {
    const e = plain(CountingCompulsion, "Counting Compulsion");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ data: { activation: { type: "special" }, target: { affects: { type: "self" } } } });
    const [effect] = e.effects;
    expect(effect.options).toMatchObject({ expiry: "targetEnd" });
    expect(effect.changes).toHaveLength(7);
    expect(effect.changes?.[0]).toEqual(ChangeHelper.disadvantageAttackChange());
    expect(effect.midiChanges).toEqual([ChangeHelper.midiNoReactionsChange()]);
  });

  it("reads absorption written with \"hp\" or a named creature's pronoun", () => {
    const hp = plain(Absorption, "Lightning Absorption", "Whenever the test tree is subjected to lightning damage, it takes no damage and instead regains a number of hp equal to the lightning damage dealt.");
    expect(hp.effects).toMatchObject([{ name: "Absorption: lightning", midiChanges: [ChangeHelper.overrideChange("-1", 20, "system.traits.da.lightning")] }]);
    const named = plain(Absorption, "Psychic Absorption", "Whenever the test duke is subjected to psychic damage, he takes no damage and instead regains hit points equal to half the psychic damage dealt.");
    expect(named.effects).toMatchObject([{ midiChanges: [ChangeHelper.overrideChange("-0.5", 20, "system.traits.da.psychic")] }]);
  });

  it("gives the stone's bearer +1 to saving throws", () => {
    expect(plain(CreateLuckyStone, "Create Lucky Stone").effects).toMatchObject([{ name: "Lucky Stone", changes: [ChangeHelper.ruleBonusChange("save", "1")] }]);
  });

  it("calls the future self as a utility and saves against Stunned when it is destroyed", () => {
    const e = plain(CallToTheFuture, "Call to the Future", "The test drifter calls its future self. If the test drifter's future self is destroyed, the test drifter must succeed on a DC 11 Wisdom saving throw or be stunned until the end of its next turn.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ data: { target: { affects: { type: "space", count: "1" } } } });
    expect(e.clearAutoEffects).toBe(true);
    const [save] = e.additionalActivities;
    expect(save).toMatchObject({ init: { name: "Future Self Destroyed", id: "ddbFutureSelfSav", type: "save" }, build: { saveOverride: { ability: ["wis"], dc: { formula: "11" } }, targetOverride: { affects: { type: "self" } } }, overrides: { noeffect: false } });
    expect(e.effects).toMatchObject([{ statuses: ["Stunned"], activityTypesMatch: ["save"], options: { expiry: "targetEnd" } }]);
  });

  it("reads the breath's type from Breath Born as the burst does", () => {
    const e = plain(DraconicBreath, "Draconic Breath (Recharge 6)", "Each creature in the area takes 14 (4d6) damage of the type noted in its Breath Born trait.");
    expect(e).toBeInstanceOf(BurstOfBreath);
    expect(plain(DraconicBreath, "Draconic Breath (Recharge 6)", "Each creature in the area takes 14 (4d6) fire damage.").activity).toBeNull();
  });

  it("gives skill Advantage as passive effects, the tracker's as a toggle", () => {
    expect(plain(DiligentSentinel, "Diligent Sentinel").effects).toMatchObject([{ options: { transfer: true }, changes: [ChangeHelper.advantageSkillChange("prc")] }]);
    expect(plain(DiligentTracker, "Diligent Tracker").effects).toMatchObject([{ options: { transfer: true, disabled: true }, changes: [ChangeHelper.advantageSkillChange("prc"), ChangeHelper.advantageSkillChange("sur")] }]);
    const eyes = plain(DozensOfEyes, "Dozens of Eyes");
    expect(eyes.effects.map((effect) => effect.name)).toEqual(["Dozens of Eyes", "Dozens of Eyes: Perception"]);
    expect(eyes.effects[0]).toMatchObject({ ac5eOnly: true, ac5eChanges: [{ value: "riderStatuses.blinded" }] });
    expect(eyes.effects[1].changes).toEqual([ChangeHelper.advantageSkillChange("prc")]);
  });

  it("puts each failed save's condition on the save", () => {
    expect(plain(DiscombobulatingBite, "Discombobulating Bite").effects).toMatchObject([{ name: "Discombobulated", statuses: ["Incapacitated"], activityTypesMatch: ["save"], options: { expiry: "targetEnd" } }]);
    expect(plain(DevilsInk, "Devil's Ink").effects).toMatchObject([{ name: "Fiendish Tattoo", activityTypesMatch: ["save"], options: { durationSeconds: 86400 } }]);
    const chatter = plain(DivisiveChatter, "Divisive Chatter");
    expect(chatter.activity).toMatchObject({ data: { target: { affects: { type: "creature", count: "4" } } } });
    expect(chatter.effects).toMatchObject([{ name: "Irritated", activityTypesMatch: ["save"], options: { durationSeconds: 60 } }]);
  });

  it("targets one concentrating caster, and the whelp's transformation itself", () => {
    expect(plain(DisruptConcentration, "Disrupt Concentration").activity).toMatchObject({ noTemplate: true, data: { range: { units: "ft", value: 30 }, target: { affects: { type: "creature", count: "1" } } } });
    expect(plain(DefensiveTransformation, "Defensive Transformation (Whelp Form Only)").activity).toMatchObject({ data: { range: { units: "self" }, target: { affects: { type: "self" } } } });
  });

  it("disorients on the Wisdom save and leaves the fall's Dexterity save to the first move", async () => {
    const e = feature(DistortionGaze, "Distortion Gaze", "");
    expect(e.activity).toEqual({ name: "Wisdom Save", primaryOnly: true });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([
      { name: "Prone", statuses: ["Prone"], activityMatch: "Dex Save" },
      { name: "Disoriented", activityMatch: "Wisdom Save", options: { expiry: "targetStart" } },
    ]);
    expect(e.effects[0].options).toBeUndefined();
    e.document.system.activities = {
      wis: { _id: "wis", name: "Wisdom Save", type: "save", save: { ability: new Set(["wis"]) }, activation: { type: "turnStart" } },
      dex: { _id: "dex", name: "Dex Save", type: "save", save: { ability: new Set(["dex"]) }, activation: { type: "turnStart" } },
    };
    await e.cleanup();
    const [wis, dex] = e.activities;
    expect(wis.activation).toEqual({ type: "turnStart" });
    expect(dex.activation).toMatchObject({ type: "special", condition: expect.stringContaining("moves for the first time") });
    expect(dex.range).toMatchObject({ units: "spec" });
  });

  it("gives ranged attacks against the demon Disadvantage under midi and AC5e", () => {
    const [effect] = plain(Distortion, "Distortion").effects;
    expect(effect.options).toMatchObject({ transfer: true });
    expect(effect.midiChanges).toEqual([
      ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.rwak"),
      ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.rsak"),
    ]);
    expect(effect.ac5eChanges).toEqual([ChangeHelper.ac5eChange("actionType.rwak || actionType.rsak", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")]);
  });

  it("makes conditional standing and divination advice special activations", () => {
    expect(plain(DuelistsMobility, "Duelist's Mobility").activity).toMatchObject({ data: { activation: { type: "special" } } });
    const advice = plain(DeceptiveAdvice, "Deceptive Advice");
    expect(advice.type).toBe("utility");
    expect(advice.activity).toMatchObject({ data: { activation: { type: "special" }, target: { affects: { type: "self" } } } });
    expect(advice.effects).toMatchObject([{ options: { durationSeconds: 60 }, changes: [ChangeHelper.advantageSkillChange("dec")] }]);
  });

  it("grants the strife temporary hit points and its next attack's Advantage on psychic damage nearby", () => {
    const e = plain(Delight, "Delight");
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ name: "Temporary Hit Points", data: { activation: { type: "special" }, healing: { types: ["temphp"] }, target: { affects: { type: "self" } } } });
    expect(e.additionalActivities[0].init).toEqual({ name: "Advantage", id: "ddbDelightAdvant", type: "utility" });
    expect(e.additionalActivities[0].overrides).toMatchObject({ noeffect: false });
    expect(e.effects).toMatchObject([{ activityMatch: "Advantage", daeSpecialDurations: ["1Attack"], options: { expiry: "sourceEnd" }, changes: [ChangeHelper.ruleAdvantageChange("attack")] }]);
  });

  it("devours a grappled creature and bites on later turns, leaving the pry check an action", () => {
    const e = plain(DevouringEmbrace, "Devouring Embrace");
    expect(e.activity).toMatchObject({ name: "Jaws Damage", primaryOnly: true, data: { activation: { type: "special" } } });
    expect(e.additionalActivities[0]).toMatchObject({ init: { name: "Devour", id: "ddbDevourEmbrace", type: "utility" }, build: { activationOverride: { type: "action" }, rangeOverride: { units: "ft", value: 5 } }, overrides: { noeffect: false } });
    expect(e.effects).toMatchObject([{ name: "Devoured", statuses: ["Restrained"], activityMatch: "Devour" }]);
  });

  it("makes the smear's Constitution save the turn start of another creature near the target", async () => {
    const e = feature(DefilingSmear, "Defiling Smear", "");
    e.document.system.activities = {
      con: { _id: "con", type: "save", save: { ability: new Set(["con"]) }, activation: { type: "bonus" }, target: { affects: { type: "" } } },
      dex: { _id: "dex", type: "save", save: { ability: new Set(["dex"]) }, activation: { type: "bonus" } },
    };
    await e.cleanup();
    expect(e.activities[0].activation).toMatchObject({ type: "special", condition: expect.stringContaining("starts its turn within 30 feet") });
    expect(e.activity).toEqual({ noTemplate: true });
    expect(e.activities[0].target).toMatchObject({ affects: { type: "creature", count: "1" } });
    expect(e.activities[0].range).toMatchObject({ units: "spec" });
    expect(e.activities[1].activation).toEqual({ type: "bonus" });
  });

  it("rolls the gaze's first damage, turns the target to mist and repeats the save for the later damage", () => {
    const e = plain(DisintegratingGaze, "Disintegrating Gaze (Recharge 5-6)", "A creature the test eye looks at makes a DC 19 Constitution saving throw or take 27 (6d8) necrotic damage and turns to fog. The fog can repeat the saving throw on each of its turns, taking 13 (3d8) necrotic damage on a failure.");
    expect(e.activity).toMatchObject({ data: { damage: { parts: [{ number: 6, denomination: 8, types: ["necrotic"] }] } } });
    expect(e.additionalActivities[0]).toMatchObject({
      init: { name: "Repeat Save", id: "ddbDisintegRepSv", type: "save" },
      build: { saveOverride: { ability: ["con"], dc: { formula: "19" } }, damageParts: [{ number: 3, denomination: 8, types: ["necrotic"] }], onSave: "none", activationOverride: { type: "special" } },
    });
    const [cloud] = e.effects;
    expect(cloud).toMatchObject({ name: "Misty Cloud", activityTypesMatch: ["save"], options: { durationSeconds: 60 } });
    expect(cloud.changes).toContainEqual(ChangeHelper.overrideChange("10", 50, "system.attributes.movement.speeds.fly"));
    expect(cloud.changes).toContainEqual(ChangeHelper.overrideChange("0", 50, "system.attributes.movement.speeds.walk"));
    expect(plain(DisintegratingGaze, "Disintegrating Gaze", "The test spawn stares.").additionalActivities).toEqual([]);
  });

  it("keeps the counter a reaction utility and heals the Queen for a countered spell", () => {
    const e = plain(AbsorbSpell, "Absorb Spell");
    expect(e.type).toBe("utility");
    expect(e.additionalActivities[0]).toMatchObject({
      init: { name: "Regain Hit Points", id: "ddbAbsorbSpellHl", type: "heal" },
      build: { healingPart: { bonus: "5", types: ["healing"] }, activationOverride: { type: "special" }, targetOverride: { affects: { type: "self" } }, rangeOverride: { units: "self" } },
    });
  });

  it("heals one willing creature with the tonic, with no area", async () => {
    const e = feature(HealingTonic, "Healing Tonic (2/Day)", "");
    e.document.system.activities = { heal: { _id: "heal", type: "heal", target: { template: { type: "radius", size: "5" }, affects: { type: "" } } } };
    await e.cleanup();
    expect(e.activities[0].target).toMatchObject({ template: { type: "" }, affects: { type: "creature", count: "1" } });
  });

  it("makes the dream heal a special activation for a target that saved", async () => {
    const e = feature(EncourageDreams, "Encourage Dreams (Recharge 5-6)", "");
    expect(e.activity).toMatchObject({ primaryOnly: true, data: { target: { affects: { type: "creature", count: "3" } } } });
    e.document.system.activities = {
      save: { _id: "save", type: "save", activation: { type: "action" } },
      heal: { _id: "heal", type: "heal", activation: { type: "action" }, target: { affects: { type: "" } } },
    };
    await e.cleanup();
    expect(e.activities[0].activation).toEqual({ type: "action" });
    expect(e.activities[1]).toMatchObject({ activation: { type: "special" }, target: { affects: { type: "creature", count: "1" } } });
  });

  it("reads unbracketed dice of the type an earlier trait names", () => {
    const leaves = plain(ElementalLeaves, "Elemental Leaves (Recharge 6)", "Each creature near the test tree takes 21 6d6 damage of the type noted in the Lineage trait.");
    expect(leaves).toBeInstanceOf(BurstOfBreath);
    expect(leaves.activity).toMatchObject({ removeDamageParts: true, damageParts: [{ number: 6, denomination: 6, types: ["acid", "cold", "fire", "lightning", "poison"] }] });
    expect(plain(ElementalLeaves, "Elemental Leaves (Recharge 6)", "Each creature takes 21 (6d6) acid damage.").activity).toBeNull();
    const flask = plain(ExplosiveFlask, "Explosive Flask (Recharge 5-6)", "A creature caught in the burst takes 10 3d6 damage of the type determined by Apothecary.");
    expect(flask.activity).toMatchObject({ primaryOnly: true, removeDamageParts: true, damageParts: [{ number: 3, denomination: 6, types: ["acid", "cold", "fire", "lightning", "poison"] }] });
    expect(plain(ExplosiveFlask, "Explosive Flask", "A creature takes 14 (4d6) fire damage.").activity).toBeNull();
  });

  it("reads a type listed by the variant it depends on", () => {
    const e = plain(ChosenDamageType, "Enchanted Weapons", "When the test rider hits with any weapon, the weapon deals an extra 2d8 damage of a type depending on the rider: cold (dusk rider), fire (noon rider), radiant (dawn rider).");
    expect(e.activity).toMatchObject({ allowCritical: true, damageParts: [{ number: 2, denomination: 8, types: ["cold", "fire", "radiant"] }] });
    expect(plain(ChosenDamageType, "Enchanted Weapons", "When the test rider hits with any weapon, the weapon deals an extra 2d8 cold damage.").activity).toBeNull();
  });

  it("splits the tendrils' touch damage from the damage beneath the hovering monster", () => {
    const text = "A creature that touches the test eel or hits it with a melee attack while within 5 feet of it takes 3 (1d6) lightning damage. Any creature that starts its turn beneath the drifting test eel takes 3 (1d6) lightning damage.";
    const e = plain(ElectrifiedTendrils, "Electrified Tendrils", text);
    expect(e.activity).toMatchObject({ activationType: "special", primaryOnly: true, removeDamageParts: true, damageParts: [{ number: 1, denomination: 6, types: ["lightning"] }] });
    expect(e.activity?.damageParts).toHaveLength(1);
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Beneath the Skyfish", id: "ddbTendrilsUnder", type: "damage" }, build: { damageParts: [{ number: 1, denomination: 6, types: ["lightning"] }], activationOverride: { type: "special" }, rangeOverride: { units: "ft", value: 15 } } }]);
    expect(plain(ElectrifiedTendrils, "Electrified Tendrils", "The test fish glows.").additionalActivities).toEqual([]);
  });

  it("makes the enchanted arrow's save the next bow hit, with one effect per option", () => {
    const e = plain(EnchantedArrows, "Enchanted Arrows");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.activity).toMatchObject({ name: "Enchanted Arrow Hit", primaryOnly: true, activationType: "special", data: { midiProperties: { chooseEffects: true } } });
    expect(e.additionalActivities).toMatchObject([{ init: { name: "Enchant Arrow", id: "ddbEnchantArrow0", type: "utility" }, build: { activationOverride: { type: "bonus" }, targetOverride: { affects: { type: "self" } } } }]);
    expect(e.effects.map((effect) => effect.name)).toEqual(["Enchanted Arrows: Confusion", "Enchanted Arrows: Fear", "Enchanted Arrows: Laughter", "Enchanted Arrows: Sleep"]);
    expect(e.effects.every((effect) => effect.activityMatch === e.activity.name)).toBe(true);
    expect(e.effects[0]).toMatchObject({ options: { expiry: "targetEnd" }, midiChanges: [ChangeHelper.midiNoReactionsChange()], ac5eChanges: [ChangeHelper.ac5eNoReactionsChange()] });
    expect(e.effects[3]).toMatchObject({ statuses: ["Unconscious"], options: { durationSeconds: 60 } });
  });

  it("encloses a grappled creature, with its poison dice and the burst save as later rolls", () => {
    const text = "The test demon encloses a creature grappled by it, and the grapple ends. While enclosed, the target is blinded and restrained, and it takes 21 (6d6) poison damage at the start of each of the test demon's turns. If the test demon takes 30 damage or more on a single turn from the enclosed creature, the test demon must succeed on a DC 15 Constitution saving throw at the end of that turn or expel the creature.";
    const e = plain(Enclose, "Enclose", text);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Enclose", removeDamageParts: true, noTemplate: true, data: { target: { affects: { type: "creature", count: "1" } }, range: { units: "touch" } } });
    expect(e.additionalActivities).toMatchObject([
      { init: { name: "Enclosed Damage", id: "ddbEncloseDamage", type: "damage" }, build: { damageParts: [{ number: 6, denomination: 6, types: ["poison"] }], activationOverride: { type: "special" } } },
      { init: { name: "Growth Bursts", id: "ddbEncloseBursts", type: "save" }, build: { saveOverride: { ability: ["con"], dc: { formula: "15" } }, targetOverride: { affects: { type: "self" } }, rangeOverride: { units: "self" } } },
    ]);
    expect(e.effects).toMatchObject([{ name: "Enclosed", statuses: ["Blinded", "Restrained"], activityMatch: "Enclose" }]);
  });

  it("gives check Disadvantage on a blast hit and enrages on a failed save", () => {
    const blast = plain(EnervatingBlast, "Enervating Blast", "Hit: 9 (2d6 + 2) cold damage, and the target has disadvantage on Strength and Dexterity checks until the end of its next turn.");
    expect(blast.effects).toMatchObject([{ activityTypesMatch: ["attack"], options: { expiry: "targetEnd" }, changes: [ChangeHelper.disadvantageAbilityCheckChange("str"), ChangeHelper.disadvantageAbilityCheckChange("dex")] }]);
    expect(plain(EnervatingBlast, "Enervating Blast", "Hit: 9 (2d6 + 2) cold damage.").effects).toEqual([]);
    const rage = plain(EssenceOfRage, "Essence of Rage", "Hit: 7 (2d4 + 2) necrotic damage, and the target must succeed on a DC 11 Charisma saving throw or be enraged until the end of its next turn.");
    expect(rage.effects).toMatchObject([{
      name: "Enraged",
      activityTypesMatch: ["save"],
      options: { expiry: "targetEnd" },
      changes: [ChangeHelper.ruleAdvantageChange("attack", { conditions: [ChangeHelper.MELEE_ATTACK_FILTER] })],
      midiChanges: [ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
      ac5eChanges: [ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
    }]);
  });

  it("makes the cage's save a special activation for the creature touching it, frightened to its next turn's end", () => {
    const text = "Anyone who touches the cage or hits it with a melee weapon attack must succeed on a DC 12 Wisdom saving throw or take 4 (1d8) psychic damage and be frightened until the end of its next turn. The test cage crumbles after 1 hour in rain.";
    const e = plain(EnchantedCage, "Enchanted Cage", text);
    expect(e.activity).toMatchObject({ noTemplate: true, activationType: "special", data: { target: { affects: { type: "creature", count: "1" } }, range: { units: "spec" } } });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ statuses: ["Frightened"], activityTypesMatch: ["save"], options: { expiry: "targetEnd" } }]);
    const other = plain(EnchantedCage, "Enchanted Cage", "The cage floats.");
    expect(other.activity).toBeNull();
    expect(other.clearAutoEffects).toBe(false);
  });

  it("ends the lure's charm at the start of the charmed creature's next turn", () => {
    const e = plain(EtherealLure, "Ethereal Lure (Recharge 4-6)", "The light lasts until the start of the test worm's next turn. A creature that sees it must succeed on a DC 11 Wisdom saving throw or be charmed until the start of its next turn.");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toMatchObject([{ name: "Charmed", statuses: ["Charmed"], activityTypesMatch: ["save"], options: { expiry: "targetStart" } }]);
    const other = plain(EtherealLure, "Ethereal Lure", "The test worm glows.");
    expect(other.clearAutoEffects).toBe(false);
    expect(other.effects).toEqual([]);
  });
});
