import DDBEnricherFactoryMixin from "./mixins/DDBEnricherFactoryMixin";
import * as GenericEnrichers from "./generic/_module";
import * as MonsterEnrichers from "./monster/_module";
import { logger, utils } from "../../lib/_module";
import DDBMonsterFeature from "../monster/features/DDBMonsterFeature";
import type DDBEnricherData from "./data/DDBEnricherData";

export default class DDBMonsterFeatureEnricher extends DDBEnricherFactoryMixin<Record<string, string>> {
  // monster and monsterName are assigned in load() before any enricher lookup runs
  monster!: I5eMonsterData;
  monsterName!: string;
  monsterHintName: string | null;
  // diagnostic data, only set when a monster enricher match is found
  hints?: {
    monsterHintName: string;
    featName: string;
  };

  _splitNameLoader(): DDBEnricherData | null {
    if (!this.name) return null;
    this.name = this.name.split("(")[0].trim();
    return this._loadEnricherData();
  }

  _defaultNameLoader(): DDBEnricherData | null {
    if (!this.name) return null;
    const monsterHintName = utils.pascalCase(this.monsterHintName ?? this.monsterName);
    const featName = utils.pascalCase(this.name);
    const Enricher = (MonsterEnrichers as TEnricherGroupMap)[monsterHintName]?.[featName];
    if (!Enricher) {
      if (this.name.includes("(")) {
        return this._splitNameLoader();
      }
      return this._genericFallbackLoader();
    }
    this.hints = {
      monsterHintName,
      featName,
    };
    return new Enricher({
      ddbEnricher: this,
    });
  }

  /**
   * A monster-name hint (MONSTER_NAME_HINT_INCLUDES) routes resolution to a
   * per-monster enricher group before the generic feature-name maps are ever
   * consulted. When that group has no match for the feature, fall back to the
   * generic maps so hint-mapped monsters (e.g. "Empyrean (Celestial)") keep
   * cross-monster automation like Legendary Resistance.
   */
  _genericFallbackLoader(): DDBEnricherData | null {
    if ((this.monsterHintName ?? this.monsterName) === "Generic") return null;
    const genericHint = this._genericFeatureHint(this.name ?? "") ?? this._genericTextHint();
    if (!genericHint) return null;
    this.monsterHintName = "Generic";
    this.hintName = genericHint;
    return this._loadEnricherData();
  }

  override _loadEnricherData(): DDBEnricherData | null {
    const monsterHintName = this.monsterHintName ?? this.monsterName;
    const hintName = this.hintName;
    if (!hintName || !this.ENRICHERS?.[monsterHintName]?.[hintName]) {
      return this._defaultNameLoader();
    }
    return new this.ENRICHERS[monsterHintName][hintName]({
      ddbEnricher: this,
    });
  }


  _getMonsterNameHint(): void {
    if (this.is2014) {
      const keys = Object.keys(this.MONSTER_NAME_HINT_2014_INCLUDES);
      const hint = keys.find((key: string) => this.monsterName.includes(key));
      if (hint) {
        this.monsterHintName = this.MONSTER_NAME_HINT_2014_INCLUDES[hint];
        return;
      }
    }
    const keys = Object.keys(this.MONSTER_NAME_HINT_INCLUDES);
    const hint = keys.find((key: string) => this.monsterName.includes(key));

    if (hint) {
      this.monsterHintName = this.MONSTER_NAME_HINT_INCLUDES[hint];
      return;
    }

    // a monster's own enricher for a feature beats the generic feature-name maps ("Lair Actions")
    const name = this.name ?? "";
    const ownGroup = (MonsterEnrichers as TEnricherGroupMap)[utils.pascalCase(this.monsterName)];
    if (ownGroup?.[utils.pascalCase(name)] || ownGroup?.[utils.pascalCase(name.split("(")[0].trim())]) {
      this.monsterHintName = this.monsterName;
      return;
    }

    // no monster or monster partial match, check generic options
    const genericHint = this._genericFeatureHint(this.name ?? "");
    if (genericHint) {
      this.monsterHintName = "Generic";
      this.hintName = genericHint;
      return;
    }

    logger.debug(`No Monster Name Hint for ${this.name} (${this.monsterName})`);

    this.monsterHintName = this.monsterName;
  }

  /** Resolve a feature name against the generic feature-name maps. */
  _genericFeatureHint(name: string): string | null {
    const splitName = name.split("(")[0].trim();
    const exactHint = Object.keys(this.GENERIC_FEATURE_NAME)
      .find((key: string) => name === key || splitName === key);
    if (exactHint) return this._ownerTurnAuraHint(this.GENERIC_FEATURE_NAME[exactHint]);

    const startsWithHint = Object.keys(this.GENERIC_FEATURE_NAME_STARTS_WITH)
      .find((key: string) => name.startsWith(key));
    if (startsWithHint) return this.GENERIC_FEATURE_NAME_STARTS_WITH[startsWithHint];

    const includesHint = Object.keys(this.GENERIC_FEATURE_NAME_INCLUDES)
      .find((key: string) => name.includes(key));
    if (includesHint) return this.GENERIC_FEATURE_NAME_INCLUDES[includesHint];

    return null;
  }

  /**
   * A shared aura name read on the target's turn ("Any creature that starts its turn within 10 feet
   * of the toad takes ...") that this monster prints on its own turn instead ("At the start of each
   * of the drowned master's turns, each creature within 5 feet of it takes ...") is a damage aura.
   * One whose turn sentence calls for a save (the thuellai's), or spares some creatures ("each
   * creature that isn't a sarcopike", "each hostile creature", "each creature of its choice", which
   * the region cannot tell apart), is left for the parser.
   */
  _ownerTurnAuraHint(hint: string): string {
    if (hint !== "Turn Start Aura Save") return hint;
    const text = ((this.ddbParser as DDBMonsterFeature | null)?.strippedHtml ?? "").replace(/[’‘]/g, "'");
    if ((/\b(?:starts?|ends?) (?:its|their|each) turn\b/i).test(text)) return hint;
    const ownerTurn = text.split(/[.!]/).find((sentence) => (/\bAt the (?:start|end) of each of .+?'s turns\b/i).test(sentence));
    const damages = ownerTurn && (/\btakes? \d+ \(\d+d\d+/i).test(ownerTurn)
      && !(/\bsaving throw\b|\bisn't an?\b|\bother than\b|\bexcept\b|\b(?:hostile|enemy|enemies|allied|ally|allies|friendly)\b|\bof (?:its|their|his|her|[^,]{1,40}?'s) choice\b/i).test(ownerTurn);
    return damages ? "Damage Aura" : hint;
  }

  /**
   * Resolve a feature with no name match by what its text does. Only reached once every name map
   * has missed, so a named enricher always wins over these.
   */
  _genericTextHint(): string | null {
    const parser = this.ddbParser as DDBMonsterFeature | null;
    // a legendary or lair block summary quotes the options listed under it
    if (!parser || parser.isBlockSummary) return null;
    const text = (parser.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
    if (!text) return null;
    // the parser resolves its activation after the enricher loads, so the section stands in for it
    const activation = parser.actionData?.activation?.type ?? parser.type;
    if (MonsterEnrichers.Generic.BasicActions.matches(this.name ?? "", text, activation)) {
      return "Basic Actions";
    }
    if (MonsterEnrichers.Generic.AbilityDrain.matches(text)) return "Ability Drain";
    if (MonsterEnrichers.Generic.RisesUnderControl.matches(text)) return "Rises Under Control";
    if (MonsterEnrichers.Generic.BurningRider.matches(text)) return "Burning Rider";
    if (MonsterEnrichers.Generic.Elusive.matches(text)) return "Elusive";
    if (MonsterEnrichers.Generic.GrappleInstead.matches(text)) return "Grapple Instead";
    if (MonsterEnrichers.Generic.SaveOnHit.matches(text)) return "Save On Hit";
    if (MonsterEnrichers.Generic.NextAttackDisadvantage.matches(this.name ?? "", text)) return "Next Attack Disadvantage";
    if (MonsterEnrichers.Generic.RolledDamageType.matches(text)) return "Rolled Damage Type";
    if (MonsterEnrichers.Generic.ConditionSaveDisadvantage.matches(text)) return "Condition Save Disadvantage";
    return null;
  }

  override _getNameHint(): void {
    const name = this.name ?? "";
    const fullHint = (this.is2014 ? this.NAME_HINTS_2014[this.monsterName]?.[name] : null)
      ?? this.NAME_HINTS[this.monsterName]?.[name];

    if (fullHint) {
      this.hintName = fullHint;
      return;
    }

    this._getMonsterNameHint();
    if (this.monsterHintName === "Generic") return;

    // _getMonsterNameHint always sets monsterHintName; the fallback mirrors its final branch
    const monsterHintName = this.monsterHintName ?? this.monsterName;
    const partialHint = (this.is2014 ? this.NAME_HINTS_2014[monsterHintName]?.[name] : null)
      ?? this.NAME_HINTS[monsterHintName]?.[name];
    if (partialHint) {
      this.hintName = partialHint;
      return;
    }

    this.hintName = this.name;
  }

  constructor({
    activityGenerator,
    notifier = null,
  }: {
    activityGenerator: TActivityGenerator;
    notifier?: NotifierV1 | null;
    fallbackEnricher?: string;
  }) {
    super({
      activityGenerator,
      effectType: "feat",
      enricherType: "monster",
      notifier,
    });
    this.monsterHintName = null;
  }

  override async load({ ddbParser, document, name = null, monster, is2014 = null }: {
    ddbParser: DDBMonsterFeature;
    document?: I5eWeaponItem | I5eFeatItem | I5eInventoryItem;
    name?: string | null;
    monster: I5eMonsterData;
    is2014?: boolean | null;
  }): Promise<void> {
    this.monster = monster;
    this.monsterName = this.monster.name;
    await super.load({ ddbParser, document, name, is2014 });
  }

  // name includes for monsters only match against the name
  MONSTER_NAME_HINT_2014_INCLUDES: Record<string, string> = {
    // "Dragon": "Dragon",
  };

  // name includes for monsters only match against the name
  MONSTER_NAME_HINT_INCLUDES: Record<string, string> = {
    // "Dragon": "Dragon",
    "Animated Object (": "Summon Animated Object",
    "Empyrean (": "Empyrean",
    "Giant Insect (": "Giant Insect",
    "Force Ballista": "Eldritch Cannon",
    "Flamethrower": "Eldritch Cannon",
    "Protector": "Eldritch Cannon",
    // its Earth-Shaking Movement differs from the scions' generic placed zone; other features
    // still reach the generic maps through the fallback loader
    "Zaratan": "Zaratan",
    // the Vestige Patron companion actors, one per form ("Vestige Companion (Fiend)")
    "Vestige Companion (": "Vestige Companion",
    // the Horrors Within darklord and her Project_Lamordia reprint ("CEO Viktra Mordenheim")
    "Viktra Mordenheim": "Viktra Mordenheim",
    // one stat block per body form ("Unspeakable Horror (Aberrant Armor)")
    "Unspeakable Horror": "Unspeakable Horror",
    // "Witchlight Hand (Small)"
    "Witchlight Hand": "Witchlight Hand",
    // one stat block per breath form ("Animated Breath (Lightning Form)")
    "Animated Breath": "Animated Breath",
    // the four time dragons ("Young Time Dragon", "Time Dragon Wyrmling")
    "Time Dragon": "Time Dragon",
    // one stat block per form ("Planar Incarnate (Celestial Form)")
    "Planar Incarnate (": "Planar Incarnate",
  };

  override NAME_HINTS_2014: Record<string, Record<string, string>> = {};

  override NAME_HINTS: Record<string, Record<string, string>> = {
    "Elemental Cultist": {
      "Elemental Absorption (1/Day)": "Elemental Absorption",
    },
    // ahead of the generic "Tail" route (Infernal Wound)
    "Succulent Dragon": {
      "Tail": "Tail",
    },
  };

  GENERIC_FEATURE_NAME: Record<string, string> = {
    // "<types> damage dealt by <the monster> ignores resistance" and "this damage ignores
    // resistance and immunity" (monster/Generic/IgnoreDamageResistance.ts); text without the clause
    // is left alone, so the shared names are safe
    "Antimagic Cone": "Antimagic Cone",
    "Flutter-Leap": "Falling Resistance",
    "Pelvic Membrane": "Falling Resistance",
    "Athletic and Pneumatized": "Falling Resistance",
    "Feathered and Pneumatized": "Falling Resistance",
    "Hellfire": "Ignore Damage Resistance",
    "Hoarfrost": "Ignore Damage Resistance",
    "Shadow Strength": "Ignore Damage Resistance",
    "Storm of the Gods": "Ignore Damage Resistance",
    "Corruption": "Ignore Damage Resistance",
    "Power of the Storm": "Ignore Damage Resistance",
    "Ultimate Corruption": "Ignore Damage Resistance",
    "Inescapable Destruction": "Ignore Damage Resistance",
    "Virulent Weapons": "Ignore Damage Resistance",
    "Rending Bite": "Ignore Damage Resistance",
    "Needle Hairs": "Ignore Damage Resistance",
    "Guillotine Blade": "Ignore Damage Resistance",
    "Whirling Bonesaw": "Ignore Damage Resistance",
    "Touch of Death": "Ignore Damage Resistance",
    "Chill of the Void": "Ignore Damage Resistance",
    "Blood Frenzy": "Blood Frenzy",
    "Ambusher": "Ambusher",
    "Assassinate": "Ambusher",
    "Battle Readiness": "Ambusher",
    "Sorcery Points": "Sorcery Points",
    "Metamagic": "Sorcery Points",
    "Quickened Spell": "Metamagic Option",
    "Twinned Spell": "Metamagic Option",
    "Heightened Spell": "Metamagic Option",
    "Subtle Spell": "Metamagic Option",
    "Careful Spell": "Metamagic Option",
    "Distant Spell": "Metamagic Option",
    "Empowered Spell": "Metamagic Option",
    "Extended Spell": "Metamagic Option",
    "Variable Illumination": "Illumination",
    "Curl Up": "Curl Up",
    "Shadow Blend": "Shadow Blend",
    "Relentless Endurance": "Relentless Endurance",
    "Howl": "Save Success Condition",
    "Temporal Strike": "Temporal Strike",
    "Three Heads": "Three Heads",
    "Unyielding": "Unyielding",
    "Aversion of Fire": "Aversion of Fire",
    "Blurred Form": "Displacement",
    "Chameleon Skin": "Hide Advantage",
    "Chameleon Carapace": "Hide Advantage",
    "Evil Eye": "Evil Eye",
    "Limited Flight": "Limited Flight",
    "Invisible in Water": "Invisible in Water",
    "Spell Turning": "Spell Turning",
    "Mounted Adept": "Mounted Adept",
    "Shadow Sword": "Shadow Sword",
    "Vigilant": "Vigilant",
    "Brave": "Brave",
    "Dark Devotion": "Dark Devotion",
    "Death Throes": "Death Throes",
    "Detect": "Detect",
    "Duergar Resilience": "Duergar Resilience",
    "Echolocation": "Echolocation",
    "Dwarven Resilience": "Dwarven Resilience",
    "Etherealness": "Etherealness",
    "Evasion": "Evasion",
    "Flammable": "Flammable",
    "Displacement": "Displacement",
    "Tree Stride": "Tree Stride",
    "Rock Catching": "Rock Catching",
    "Freedom of Movement": "Ignores Difficult Terrain",
    "Unhindered": "Ignores Difficult Terrain",
    "Boundless Movement": "Ignores Difficult Terrain",
    "Sure Footing": "Ignores Difficult Terrain",
    "Trash Traversal": "Ignores Difficult Terrain",
    "Avoidance": "Evasion",
    "Fallible Invisibility": "Invisibility",
    "Fey Ancestry": "Fey Ancestry",
    "Fling": "Fling",
    "Gnome Cunning": "Gnome Cunning",
    "Heated Body": "Heated Body",
    "Grappler": "Grappler",
    "Improved Critical": "Improved Critical",
    "Invisibility": "Invisibility",
    "Lance": "Lance",
    "Leadership": "Leadership",
    // a lair's options arrive as one feature: "Lair Actions" for legacy stat blocks, and the
    // lair's own heading where a partner book folds the actions into it
    "An Apple Tree Dragon's Lair": "Lair Actions",
    "Lair Actions": "Lair Actions",
    "Light Sensitivity": "Sunlight Sensitivity",
    "Magic Resistance": "Magic Resistance",
    "Martial Role": "Martial Role",
    "Limited Magic Immunity": "Magic Resistance",
    "Mask of the Wild": "Mask of the Wild",
    "Mental Fortitude": "Mental Fortitude",
    // no Generic enricher by this name: routing Multiattack to Generic leaves it unenriched and keeps
    // the text-hint fallback (Grapple Instead, Save On Hit) off the attacks it lists
    "Multiattack": "Multiattack",
    "Multiple Heads": "Two Heads",
    "Petrifying Gaze": "Petrifying Gaze",
    "Possession": "Possession",
    "Pounce": "Pounce",
    "Trampling Charge": "Pounce",
    "Rampage": "Rampage",
    "Resilience": "Resilience",
    "Reckless": "Reckless",
    "Reversal of Fortune": "Reversal of Fortune",
    "Shared Invisibility": "Invisibility",
    "Skulker": "Skulker",
    "Shell Defense": "Shell Defense",
    "Shield": "Shield",
    "Slowing Breath": "Slowing Breath",
    "Sneak Attack": "Sneak Attack",
    "Spell Reflection": "Spell Reflection",
    "Soul Tattoo": "Summon Creatures",
    "Taunt": "Taunt",
    "Strength Drain": "Ability Drain",
    "Draining Swipe": "Ability Drain",
    "Aerial Defense": "Aerial Defense",
    "Aversion to Faith": "Sunlight Sensitivity",
    "Animate Trees": "Summon Creatures",
    "Animate Boulders": "Summon Creatures",
    "Bone Blade": "Bone Blade",
    "Corrupting Touch": "Status Rider",
    "Feline Agility": "Feline Agility",
    "Grasping Tentacle": "Grapple Conditions",
    "Suave Defense": "Suave Defense",
    "Surprise Attack": "Surprise Attack",
    "Sun Sickness": "Sunlight Sensitivity",
    "Sunlight Hypersensitivity": "Sunlight Sensitivity",
    "Sunlight Sensitivity": "Sunlight Sensitivity",
    "Sunlight Weakness": "Sunlight Sensitivity",
    "Sure-Footed": "Sure-Footed",
    "Sea Legs": "Sure-Footed",
    "Turn Resistance": "Turn Resistance",
    "Turn Immunity": "Turn Resistance",
    "Weakening Breath": "Weakening Breath",
    "Weight of Wings": "Weight of Wings",
    "Superior Invisibility": "Invisibility",
    "The Pleurossa's Lair": "Lair Actions",
    "Two Heads": "Two Heads",
    "Uncanny Dodge": "Uncanny Dodge",
    "Illumination": "Illumination",
    "Vanish": "Invisibility",
    "Aberrant Ground": "Aberrant Ground",
    "Baleful Command": "Status Rider",
    "Brutal Gore": "Status Rider",
    "Burn": "Status Rider",
    "Acid Spray": "Status Rider",
    "Chaos Blade": "Status Rider",
    "Chaos Claw": "Status Rider",
    "Chaos Staff": "Status Rider",
    "Charming": "Status Rider",
    "Curse of the Riddle": "Status Rider",
    "Cursed Touch": "Status Rider",
    "Euphoria Breath": "Status Rider",
    "Faerie Dust": "Status Rider",
    "Fiendish Blood": "Status Rider",
    "First Roar": "Status Rider",
    "Second Roar": "Status Rider",
    "Third Roar": "Status Rider",
    "Freezing Burst": "Status Rider",
    "Giggling Magic": "Status Rider",
    "Great Bow": "Status Rider",
    "Ice Spear": "Status Rider",
    "Icy Bite": "Status Rider",
    "Ocean Spear": "Status Rider",
    "Inferno Blast": "Status Rider",
    "Invitation": "Status Rider",
    "Majestic Song": "Status Rider",
    "Misty Escape": "Status Rider",
    "Mucus Cloud": "Status Rider",
    "Noxious Miasma": "Status Rider",
    "Ooze Cube": "Status Rider",
    "Psychic Warp": "Status Rider",
    "Rapport Spores": "Status Rider",
    "Ravage": "Status Rider",
    "Repulsion Breath": "Status Rider",
    "Restless Touch": "Status Rider",
    "Rotting Fist": "Status Rider",
    "Scorching Sands": "Status Rider",
    "Shadowy Teleport": "Status Rider",
    "Shimmering Shield": "Status Rider",
    "Spiteful Escape": "Status Rider",
    "Stake to the Heart": "Status Rider",
    "Steam Breath": "Status Rider",
    "Steal Body": "Status Rider",
    "Crackling Wave": "Status Rider",
    "Injecting Claw": "Status Rider",
    "Mutating Claw": "Status Rider",
    "Silver Needle": "Status Rider",
    "Stench Spray": "Status Rider",
    "Tendril": "Status Rider",
    "Tentacle Slam": "Status Rider",
    "Throw": "Throw",
    "Thunderbolt": "Status Rider",
    "Thunderous Bellow": "Status Rider",
    "Unnerving Gaze": "Status Rider",
    "Warping Hex": "Status Rider",
    "Water Jet": "Status Rider",
    "Web Strand": "Status Rider",
    "Weight of Years": "Status Rider",
    "Whirlwind": "Whirlwind",
    "Whirlwind of Sand": "Whirlwind of Sand",
    "Two-Headed": "Two Heads",
    "Intoxicating Touch": "Intoxicating Touch",
    "Slaying Longbow": "Slaying Longbow",
    "Tail Spike": "Tail Spike",
    "Tail Spine": "Tail Spike",
    "Turning Immunity": "Turn Resistance",
    "Heart of Hruggek": "Condition Save Advantage",
    "Eerie Resemblance": "Observer Check",
    "Body Thief": "Status Rider",
    "Vile Curse": "Status Rider",
    "Curse of the Evil Eye": "Status Rider",
    "Slam (Bite in Spider Form)": "Form Damage Type",
    "Wounded Fury": "Wounded Fury",
    "Panpipes": "Panpipes",
    "Ash Puff": "Status Rider",
    "Undead Slayer": "Creature Type Extra Damage",
    "Soul Sentry": "Creature Type Extra Damage",
    "Poison Spores": "Status Rider",
    "1 Beguiling Gaze": "Status Rider",
    "2 Hypnotic Gaze": "Status Rider",
    "Caustic Spores": "Ongoing Damage",
    "Disfigured Second Head": "Two Heads",
    "Second Head": "Two Heads",
    "One with Shadows": "Invisibility",
    "Brave Devotion": "Condition Save Advantage",
    "Parry and Counter": "Parry",
    "Eye of Frost": "Status Rider",
    "Giant Slayer": "Creature Type Extra Damage",
    "Duck and Cover": "Parry",
    "Doomvault Devotion": "Condition Save Advantage",
    "Glowing": "Illumination",
    "Aura of Radiance": "Illumination",
    "Shell": "Shell Defense",
    "Adhesive Blossoms": "Adhesive",
    "Reduced Threat": "Reduced Threat",
    "Barkskin": "Minimum Armor Class",
    "Mental Resistance": "Condition Save Advantage",
    "Nurtured One of Yurtrus": "Resilience",
    "Uncanny Smell": "Keen Senses",
    "Turn Resistance Aura": "Turn Resistance",
    "Yellow Blossom": "Ongoing Damage",
    "Elf": "Fey Ancestry",
    "Elven": "Fey Ancestry",
    "World-Shaking Movement": "Status Rider",
    "Grasping Root": "Ongoing Damage",
    "Whelm": "Ongoing Damage",
    "Constricting Vine": "Ongoing Damage",
    "Vortex": "Ongoing Damage",
    "Life-Draining Root": "Ongoing Damage",
    "Smother": "Ongoing Damage",
    "Engulf": "Ongoing Damage",
    "Swallow": "Ongoing Damage",
    "Spores": "Ongoing Damage",
    "Create Whirlwind": "Ongoing Damage",
    "War Cry": "War Cry",
    "Bolster": "Bolster",
    "Fortify": "Fortify",
    "Rally": "Rally",
    "Parry": "Parry",
    "Dexterous Target": "Parry",
    "Protection": "Protection",
    "Riposte": "Riposte",
    "Counterattack": "Counterattack",
    "Freeze": "Freeze",
    "Fear of Fire": "Fear of Fire",
    "Alien Mind": "Condition Save Advantage",
    "Pact Gauntlet": "Curse Cross Reference",
    "Pact Saber": "Curse Cross Reference",
    "Leviathan Will": "Condition Save Advantage",
    "Touch of Madness": "Condition Save Advantage",
    "Dual Consciousness": "Condition Save Advantage",
    "Dual Mind": "Ability Save Advantage",
    "Deadly Critical": "Improved Critical",
    "Vicious Mockery": "Vicious Mockery",
    "Command Ally": "Command Ally",
    "Warlord's Command": "Command Ally",
    "Blessing of Bountiful Generosity": "Up To Targets",
    "Curse of Poor Hospitality": "Up To Targets",
    "Fight On, You Slugs": "Up To Targets",
    "Bladed Hide": "Barbed Hide",
    "Petrifying Secretions": "Petrifying Gaze",
    "Conjure Snakes": "Summon Creatures",
    "Herd the Underworld": "Summon Creatures",
    "Storm of Crows": "Placed Zone",
    "Petrified Earth": "Placed Zone",
    "Create Ice Mephit": "Summon Creatures",
    "Divine Being": "Vigilant",
    "Tactical Discipline": "Check Save Advantage",
    "Aversion to Fire": "Fear of Fire",
    "Eldritch Restoration": "Eldritch Restoration",
    "Hellish Restoration": "Hellish Restoration",
    "Spirit Jar": "Spirit Jar",
    "Undead Restoration": "Undead Restoration",
    "Darklord Restoration": "Darklord Restoration",
    "X-Ray Scanning": "X-Ray Scanning",
    "Bloodied Fury": "Bloodied Fury",
    "Bloodied Frenzy": "Bloodied Fury",
    "Iron Scent": "Iron Scent",
    "Life Suppression": "Life Suppression",
    "Reflective Carapace": "Reflective Carapace",
    "Berserk": "Berserk",
    "Maneuver": "Maneuver",
    "Adhesive": "Adhesive",
    "Shadow Escape": "Shadow Escape",
    "Barbed Hide": "Barbed Hide",
    "Attach": "Attach",
    "Crush": "Crush",
    "Sticky Shield": "Sticky Shield",
    "Sticky Net": "Sticky Net",
    "Prone Deficiency": "Prone Deficiency",
    "Energy Drain": "Energy Drain",
    "Deflect Missile": "Deflect Missile",
    "Animal Spirit": "Animal Spirit",
    "Hunger of Yeenoghu": "Hunger of Yeenoghu",
    "Sharpened Beak": "Sharpened Beak",
    "Fey Melody": "Fey Melody",
    "Cataclysmic Event": "Cataclysmic Event",
    "Vampire Weakness": "Vampire Weakness",
    "Living Shadow": "Living Shadow",
    "Beast of Burden": "Beast of Burden",
    "Confer Fire Resistance": "Confer Fire Resistance",
    "Consume Life": "Consume Life",
    "Claws": "Grapple Conditions",
    "Grab": "Grapple Conditions",
    "Fire Aura": "Damage Aura",
    "Flame Aura": "Damage Aura",
    "Heat Aura": "Damage Aura",
    "Mimicry": "Observer Check",
    "Transparent": "Observer Check",
    "Sleep Breath": "Staged Save",
    "Petrifying Bite": "Staged Save",
    "Glaive": "Infernal Wound",
    "Infernal Glaive": "Infernal Wound",
    "Infernal Tail": "Infernal Wound",
    "Tail": "Infernal Wound",
    "Stench": "Turn Start Aura Save",
    "Deathly Stench": "Turn Start Aura Save",
    "Stench of Death": "Turn Start Aura Save",
    "Fear Aura": "Turn Start Aura Save",
    "Lordly Presence": "Lordly Presence",
    "Annihilating Aura": "Turn Start Aura Save",
    "Rotting Presence": "Turn Start Aura Save",
    "Searing Presence": "Turn Start Aura Save",
    "Aura of Menace": "Turn Start Aura Save",
    "Ophidiophobia Aura": "Turn Start Aura Save",
    "Enchanting Presence": "Turn Start Aura Save",
    "Joyful Presence": "Turn Start Aura Save",
    "Sorrowful Presence": "Turn Start Aura Save",
    "Cloud of Vermin": "Turn Start Aura Save",
    "Cold Aura": "Turn Start Aura Save",
    "Drone": "Turn Start Aura Save",
    "Putrid Aura (Acid and Poison Forms Only)": "Turn Start Aura Save",
    "Putrid Stench": "Turn Start Aura Save",
    // Summon Undead's Putrid spirit; the companion parser trims "(Putrid Only)" after enrichment
    "Festering Aura (Putrid Only)": "Turn Start Aura Save",
    "Festering Aura": "Turn Start Aura Save",
    "Toxic Aura": "Turn Start Aura Save",
    "Foul": "Foul",
    "Weight of Ages": "Weight of Ages",
    // "starts its turn within N feet" auras
    "Aberrant Form": "Turn Start Aura Save",
    "Arcane Leak": "Turn Start Aura Save",
    "Captivating Presence": "Turn Start Aura Save",
    "Chilling Aura": "Turn Start Aura Save",
    "Chilling Presence": "Turn Start Aura Save",
    "Cloak of Dawn": "Turn Start Aura Save",
    "Cloud of Insects": "Turn Start Aura Save",
    "Confounding Ugliness": "Turn Start Aura Save",
    "Confusing Burble": "Turn Start Aura Save",
    "Crippling Fear": "Turn Start Aura Save",
    "Dire Cacophony": "Turn Start Aura Save",
    "Distracting Babble": "Turn Start Aura Save",
    "Dread": "Turn Start Aura Save",
    "Dreadful": "Turn Start Aura Save",
    "Fearsome Presence": "Turn Start Aura Save",
    "Fetid Aura": "Turn Start Aura Save",
    "Fiery Aura": "Turn Start Aura Save",
    "Foment Confusion": "Turn Start Aura Save",
    "Foment Madness": "Turn Start Aura Save",
    "Foul Form": "Turn Start Aura Save",
    "Fungal Aura": "Turn Start Aura Save",
    "Ghastly Visions": "Turn Start Aura Save",
    "Gibbering": "Turn Start Aura Save",
    "Halo of Pestilence": "Turn Start Aura Save",
    "Hideous Cacophony": "Turn Start Aura Save",
    "Horrid Gnashing": "Turn Start Aura Save",
    "Immobilizing Fear": "Turn Start Aura Save",
    "Maddening Babble": "Turn Start Aura Save",
    "Nauseating Stench": "Turn Start Aura Save",
    "Numbing Aura": "Turn Start Aura Save",
    "Psychic Maelstrom": "Turn Start Aura Save",
    "Sparkling Scales": "Turn Start Aura Save",
    "Sweet Fragrance": "Turn Start Aura Save",
    "Thirst Aura": "Turn Start Aura Save",
    "Unnerving Mask": "Turn Start Aura Save",
    "Void Warping": "Turn Start Aura Save",
    "Wing Bind": "Turn Start Aura Save",
    // the tail: also "ends its turn within N feet", enemy-only and aura-is-terrain wording
    "Agonizing Aura": "Turn Start Aura Save",
    "Aura of Annihilation": "Turn Start Aura Save",
    "Aura of Blood Lust": "Turn Start Aura Save",
    "Aura of Doom": "Turn Start Aura Save",
    "Aura of Drunkenness": "Turn Start Aura Save",
    "Aura of Erebos": "Turn Start Aura Save",
    "Aura of False Divinity": "Turn Start Aura Save",
    "Aura of Fury": "Turn Start Aura Save",
    "Aura of Luck": "Turn Start Aura Save",
    "Aura of Mind Erosion": "Turn Start Aura Save",
    "Aura of Nightmares": "Turn Start Aura Save",
    "Aura of Overwhelming Splendor": "Turn Start Aura Save",
    "Blighted Aura": "Turn Start Aura Save",
    "Boon of Dread": "Turn Start Aura Save",
    "Brambleskin": "Turn Start Aura Save",
    "Cacophony of Minds": "Turn Start Aura Save",
    "Ceaseless Screaming": "Turn Start Aura Save",
    "Contamination": "Turn Start Aura Save",
    "Corrupting Mist": "Turn Start Aura Save",
    "Dreamwalker's Charm": "Turn Start Aura Save",
    "Entropic Aura": "Turn Start Aura Save",
    "Eye of the Storm": "Turn Start Aura Save",
    "Flame Essence": "Turn Start Aura Save",
    "Frozen Aura": "Turn Start Aura Save",
    "Gatekeeper's Aura": "Turn Start Aura Save",
    "Horrid Sob": "Turn Start Aura Save",
    "Lightning Aura": "Turn Start Aura Save",
    "Molten Skin": "Turn Start Aura Save",
    "Negative Energy Aura": "Turn Start Aura Save",
    "Oncoming Storm": "Turn Start Aura Save",
    "Plague of Ill Omen": "Turn Start Aura Save",
    "Predatory Aura": "Turn Start Aura Save",
    "Primordial Aura": "Turn Start Aura Save",
    "Towering Terror": "Turn Start Aura Save",
    "Unbearable Stench": "Turn Start Aura Save",
    "Vile Stench": "Turn Start Aura Save",
    "Vile Vermin": "Turn Start Aura Save",
    "Viral Aura": "Turn Start Aura Save",
    "Void Aura": "Turn Start Aura Save",
    "Whirling Blades": "Turn Start Aura Save",
    // actions and traits that leave an area on the map; a no-op where the text has no zone wording
    "Action 1: Sands of the Ancients": "Placed Zone",
    "Ash Cloud": "Placed Zone",
    "Aura of Blades": "Placed Zone",
    "Boggle Oil": "Placed Zone",
    "Briar Blast": "Placed Zone",
    "Cloud of Cards": "Placed Zone",
    "Dark Ground": "Placed Zone",
    "Death Burst": "Placed Zone",
    "Earth Eruption": "Placed Zone",
    "Earth-Shaking Movement": "Placed Zone",
    "Fetid Cloud": "Placed Zone",
    "Glacial Aura": "Placed Zone",
    "Grease Spray": "Placed Zone",
    "Gust of Wind": "Placed Zone",
    "Haboob": "Placed Zone",
    "Haunted Haboob": "Placed Zone",
    "Incendiary Smoke": "Placed Zone",
    "Lava Pool": "Placed Zone",
    "Miasma": "Placed Zone",
    "Mud Splash": "Placed Zone",
    "Nauseating Fog": "Placed Zone",
    "Oil Puddle": "Placed Zone",
    "Poison Breath": "Placed Zone",
    "Poisonous Death": "Placed Zone",
    "Power Burst": "Placed Zone",
    "Reality-Altering Words": "Placed Zone",
    "Shard Breath": "Placed Zone",
    "Shroud of Souls": "Placed Zone",
    "Slime Spray": "Placed Zone",
    "Spell Mimicry": "Placed Zone",
    "Sticky Mud": "Placed Zone",
    "Stifling Webs": "Placed Zone",
    "Stone Spikes": "Placed Zone",
    "Toxic Smoke": "Placed Zone",
    "Transparent Trap": "Placed Zone",
    "Viscous Vicinity": "Placed Zone",
    "Web of Hair": "Placed Zone",
    "Wasting Wave": "Turn Start Aura Save",
    // creatures called onto the map: read from the text, and a no-op where the text names none,
    // since "Summon Demon" and its kin are a different list on every monster
    "Abyssal Rift": "Summon Creatures",
    "Action 2: The Manifold Self": "Summon Creatures",
    "An Army from Blood": "Summon Creatures",
    "Animate Bones": "Summon Creatures",
    "Animate Husks": "Summon Creatures",
    "Animate Spirits": "Summon Creatures",
    "Attract Bats": "Summon Creatures",
    "Awaken Grove Guardians": "Summon Creatures",
    "Call Bats": "Summon Creatures",
    "Call Children": "Summon Creatures",
    "Call Rats": "Summon Creatures",
    "Call Spawn": "Summon Creatures",
    "Call Spiderlings": "Summon Creatures",
    "Call of the Archimandrite": "Summon Creatures",
    "Call the Hounds": "Summon Creatures",
    "Call to Honor": "Summon Creatures",
    "Centipede Singer": "Summon Creatures",
    "Children of Arbeyach": "Summon Creatures",
    "Children of the Forest": "Summon Creatures",
    "Children of the Lower Planes": "Summon Creatures",
    "Children of the Night": "Summon Creatures",
    "Corpses": "Summon Creatures",
    "Create Lornlings": "Summon Creatures",
    "Denizens of the Wilds": "Summon Creatures",
    "Disassemble": "Summon Creatures",
    "Disgorge Allies": "Summon Creatures",
    "Spawn Aberration": "Summon Creatures",
    "Disgorge Zombie": "Summon Creatures",
    "Elemental Servitor": "Summon Creatures",
    "Fey Mount": "Summon Creatures",
    "Flash of Inspiration": "Summon Creatures",
    "Flowing Creation": "Summon Creatures",
    "Forest Protectors": "Summon Creatures",
    "Fractal Refraction": "Summon Creatures",
    "Get In Here": "Summon Creatures",
    "Hell's Servitors": "Summon Creatures",
    "House Pests": "Summon Creatures",
    "Hunter's Quarry": "Summon Creatures",
    "Ice Wolves": "Summon Creatures",
    "Indentured Spirits": "Summon Creatures",
    "Lord's Call": "Summon Creatures",
    "Lupine Howl": "Summon Creatures",
    "Ravenous Children": "Summon Creatures",
    "Reanimate": "Summon Creatures",
    "Reinforcements": "Summon Creatures",
    "Repeating History": "Summon Creatures",
    "Rise from Death": "Summon Creatures",
    "Rise, Fallen Soldier": "Summon Creatures",
    "Sound the Horn": "Summon Creatures",
    "Summon Abyssal Hyenas": "Summon Creatures",
    "Summon Demodand": "Summon Creatures",
    "Summon Demon": "Summon Creatures",
    "Summon Devil": "Summon Creatures",
    "Summon Earth Elemental": "Summon Creatures",
    "Summon Elemental": "Summon Creatures",
    "Summon Elementals": "Summon Creatures",
    "Summon Erinyes": "Summon Creatures",
    "Summon Ice Devil": "Summon Creatures",
    "Summon Mephits": "Summon Creatures",
    "Summon Mount": "Summon Creatures",
    "Summon Nature's Avatar": "Summon Creatures",
    "Summon Servant": "Summon Creatures",
    "Summon Shadow Demon": "Summon Creatures",
    "Summon Slaadi": "Summon Creatures",
    "Summon Solar Dragon": "Summon Creatures",
    "Summon Specters": "Summon Creatures",
    "Summon Swarm": "Summon Creatures",
    "Summon Swarms of Insects": "Summon Creatures",
    "Summon Undead": "Summon Creatures",
    "Summon Water Weird": "Summon Creatures",
    "Summon Wraith": "Summon Creatures",
    "Summon Yugoloth": "Summon Creatures",
    "Teeming with Life": "Summon Creatures",
    "Unearthly Bile": "Summon Creatures",
    "Woodland Friends": "Summon Creatures",
    // ally-buff emanations
    "Aura of Authority": "Ally Buff Aura",
    "Aura of Bravery": "Ally Buff Aura",
    "Marshal Undead": "Ally Buff Aura",
    "Turning Defiance": "Ally Buff Aura",
    // enemy-debuff emanations
    "Aura of Murder": "Vulnerability Aura",
    // self-teleports; Misty Escape, Shadowy Teleport and Spiteful Escape stay on Status Rider
    "Astral Step": "Teleport",
    "Benign Transportation": "Teleport",
    "Benign Transposition": "Teleport",
    "Cloud Step": "Teleport",
    "Destined Jaunt": "Teleport",
    "Ethereal Step": "Teleport",
    "Far Realm Step": "Teleport",
    "Fey Leap": "Teleport",
    "Fey Step": "Teleport",
    "Flitterstep": "Teleport",
    "Grinning Step": "Teleport",
    "Hidden Step": "Teleport",
    "Jaunt": "Teleport",
    "Light Step": "Teleport",
    "Phase Step": "Teleport",
    "Psychic Step": "Teleport",
    "Shadow Jaunt": "Teleport",
    "Shadow Jump": "Teleport",
    "Shadow Step": "Teleport",
    "Shadowstep": "Teleport",
    "Spatial Loophole": "Teleport",
    "Starlight Step": "Teleport",
    "Teleport": "Teleport",
    "Time Slip": "Teleport",
    "Warp Step": "Teleport",
    // teleports riding on a save, damage or healing roll
    "Arcane Prowl": "Teleport",
    "Arcane Teleport": "Teleport",
    "Blinding Teleport": "Teleport",
    "Bone-Chilling Step": "Teleport",
    "Booming Step": "Teleport",
    "Corrosive Teleport": "Teleport",
    "Dark Teleport": "Teleport",
    "Deathly Teleport": "Teleport",
    "Eldritch Teleport": "Teleport",
    "Elemental Rebuke": "Teleport",
    "Fell Rebuke": "Teleport",
    "Fiery Teleport": "Teleport",
    "Flickering Teleport": "Teleport",
    "Frightening Teleport": "Teleport",
    "Radiant Teleport": "Teleport",
    "Recuperative Teleport": "Teleport",
    "Sands of Time": "Teleport",
    "Spiteful Teleport": "Teleport",
    "Shape-Shift": "Shape-Shift",
    "Tear Through Space": "Teleport",
    "Teleporting Lash": "Teleport",
    "Venomous Teleport": "Teleport",
    "Vile Teleport": "Teleport",
    "Void Warp": "Teleport",
    "Shadow Traveler": "Teleport",
    // the monster grants itself resistance for a while; shared names are text-gated
    "Battle Fury": "Self Resistance",
    "Blessing of the Raven Queen": "Self Resistance",
    "Dohma Rally": "Self Resistance",
    "Draconic Rage": "Self Resistance",
    "Enlarge": "Self Resistance",
    "Frenzy": "Self Resistance",
    "Panic Shift": "Self Resistance",
    "Phase": "Self Resistance",
    "Rage": "Self Resistance",
    "Retract": "Self Resistance",
    "Shadow Cloak": "Self Resistance",
    "Shadow Form": "Self Resistance",
    "Skin to Stone": "Self Resistance",
    "Vaprak's Rage": "Self Resistance",
    // a resistance picked on use: one enchantment per option
    "Absorb Magic": "Self Resistance",
    "Adaptive Skin": "Self Resistance",
    "Apothecary": "Self Resistance",
    "Breath Born": "Self Resistance",
    "Chromatic Resistance": "Self Resistance",
    "Dragon's Resistance": "Self Resistance",
    "Elemental Affinity": "Self Resistance",
    "Evasive Blink": "Self Resistance",
    "Infused Arsenal": "Self Resistance",
    "Resistance": "Self Resistance",
    "Stonehide Growth": "Self Resistance",
    // resistance given to other creatures
    "Alchemical Vapors": "Grant Resistance",
    "Bind": "Grant Resistance",
    "Burning Heart": "Grant Resistance",
    "Devotion": "Grant Resistance",
    "Kiss of the Frozen Heart": "Grant Resistance",
    "Liquefaction Ritual": "Grant Resistance",
    "Protective Bond": "Grant Resistance",
    "Sheltering Shield": "Grant Resistance",
    "Spell Refuge": "Grant Resistance",
    // resistance that holds only in one form or state: a Living Shadow style toggle
    "Ghostly Body": "Form Resistance",
    "Made of Shadows": "Form Resistance",
    "Orb of Water": "Form Resistance",
    "Shield of Erasmus": "Form Resistance",
    // Van Richten's Guide to Ravenloft and The Wild Beyond the Witchlight
    "Arcane Defense": "Shield",
    "Blink Step": "Teleport",
    "Flaming Blade": "Illumination",
    "Soul Light": "Illumination",
    "Telekinetic Deflection": "Parry",
    // Strixhaven: A Curriculum of Chaos
    "Avoidant Translation": "Parry",
    "Excited to Be Here": "Ambusher",
    "Lightning Flourish": "Up To Targets",
    "Miasmal Flow": "Ends Inside Damage",
    "Overriding Theorem": "Up To Targets",
    "Shadow Slip": "Ends Inside Damage",
    "Spiny Hide": "Barbed Hide",
    "Surge of Artistry": "Ends Inside Damage",
    // Fizban's Treasury of Dragons
    "Arcane Spear": "Arcane Spear",
    "Desiccating Breath": "Desiccating Breath",
    "Disorienting Breath": "Disorienting Breath",
    "Magic Shield": "Parry",
    // Critical Role: Call of the Netherdeep
    "Brain Burn": "Up To Targets",
    "Glyph of Shielding": "Parry",
    "Void Eyes": "Up To Targets",
    // Mordenkainen Presents: Monsters of the Multiverse
    "Blinding Rot": "Up To Targets",
    "Protective Shield": "Protection",
    "Spectral Dagger": "Spectral Dagger",
    "Whispers of Compulsion": "Up To Targets",
    // Journeys through the Radiant Citadel
    "Lightning Strikes": "Up To Targets",
    "Surreal Step": "Teleport",
    "Whirlpool Step": "Teleport",
    // Dragonlance: Shadow of the Dragon Queen
    "Mounted Evasion": "Evasion",
    // Monstrous Compendium Vol. 2: Dragonlance Creatures
    "Always Thinking Ahead": "Ambusher",
    // Tyranny of Dragons
    "Dragon Fanatic": "Dark Devotion",
    // The Book of Many Things
    "Flash Step": "Teleport",
    "Sinister Devotion": "Dark Devotion",
    // Bigby Presents: Glory of the Giants
    "Alert": "Ambusher",
    "Blizzard Escape": "Teleport",
    "Giant's Strikes": "Chosen Damage Type",
    "Coldfire Weapons": "Chosen Damage Type",
    "Lightning Barrage": "Up To Targets",
    "Psychic Wave": "Up To Targets",
    "Tempest Call": "Chosen Damage Type",
    // Phandelver and Below: The Shattered Obelisk
    "Watchful Eyes": "Ambusher",
    // Planescape: Adventures in the Multiverse
    "Combat Ready": "Ambusher",
    "Dictate": "Up To Targets",
    "Eternal Vigil": "Ambusher",
    "Instinctive Reflexes": "Ambusher",
    // Monstrous Compendium Vol. 3: Minecraft Creatures
    "Evasive Teleportation": "Teleport",
    // Tal'Dorei Campaign Setting Reborn
    "Brutal Critical": "Brutal Critical",
    "Dawnmartyr's Grace": "Chosen Damage Type",
    "Dawnmartyr's Rebuke": "Chosen Damage Type",
    "Focused": "Concentration Advantage",
    "Force Bolts": "Up To Targets",
    // only the printed castings: other monsters' "Healing Word (1/Day)" casts the spell itself
    "Healing Word (4th Level)": "Cast Healing",
    "Healing Word (5th Level)": "Cast Healing",
    "No Mercy": "Improved Critical",
    "Shadow Smite": "Chosen Damage Type",
    "Spirit Away": "Up To Targets",
    "Supernatural Focus": "Concentration Advantage",
    // Monstrous Compendium Vol. 4: Eldraine Creatures and Adventure Atlas: The Mortuary
    "Faerie Illumination": "Illumination",
    "Near-Death Experience": "Teleport",
    // Vecna: Eve of Ruin
    "Absorb Blow": "Damage Reduction",
    "Chromatic Rapier": "Chosen Damage Type",
    "Dazzling Visage": "Displacement",
    "Self-Preservation": "Damage Reduction",
    "Speed Spike": "Teleport",
    // Quests from the Infinite Staircase
    "Incessant Gibberish": "Concentration Disadvantage Aura",
    "Pacification": "Teleport",
    "Unfettered Steps": "Ignores Difficult Terrain",
    "Unholy Beam": "Next Attack Advantage",
    // Eberron: Forge of the Artificer, Heroes of the Borderlands, Stranger Things: Welcome to the Hellfire Club
    "Distracting Glitter": "Parry",
    "Fateful Bolt": "Next Attack Advantage",
    "Inquisitive Eye": "Marked Target",
    "Mark of Tharashk": "Marked Target",
    "Quick Disguise": "Observer Check",
    "Spontaneous Barrier": "Protection",
    "Temporal Disruption": "Teleport",
    "Words of Reason": "Ally Buff Aura",
    // Astarion's Book of Hungers, Project_Lamordia
    "Camouflage Generator": "Basic Actions",
    "Diabolic Ward": "Displacement",
    "Resilient Flesh": "Damage Reduction",
    // Ravenloft: The Horrors Within
    "Forbidden Knowledge": "Up To Targets",
    "Forced Mutations": "Up To Targets",
    "Inspiring Rally": "Up To Targets",
    "Possess Dead": "Fortify",
    "Barbed Spear (Humanoid or Hybrid Form Only)": "Infernal Wound",
    "Brand": "Teleport",
    "Impossible Geometry": "Placed Zone",
    "Possessive Aura": "Turn Start Aura Save",
    // D&D Beyond Drops
    "Transformation": "Transforms Into",
    "Twisted Reflection": "Up To Targets",
    // Forgotten Realms: Adventures in Faerûn
    "Eldritch Jaunt": "Teleport",
    "Misty Burst": "Teleport",
    "Rust's Grip": "Staged Save",
    "Unearth Ruins": "Placed Zone",
    "Blood-Soaked Resolve": "Bloodied Fury",
    "Rolling Mass": "Ignores Difficult Terrain",
    // a cast whose spell's failed save carries a condition of the feature's own
    "Tongue Twister": "Cast Failed Save",
    "Twisted Transformation": "Cast Failed Save",
    "Freezing Counterspell": "Cast Failed Save",
    "Defile": "Cast Failed Save",
    "Sticky Ball": "Adhesive",
    "Fiery Body": "Heated Body",
    "Chilling Acidic Body": "Heated Body",
    "Soulfire Nimbus": "Damage Aura",
    "Slayer's Advantage": "Ambusher",
    "Slippery Serpent": "Condition Save Advantage",
    "Otherworldly Calm": "Condition Save Advantage",
    "Night Children": "Summon Creatures",
    "Summon Fiend": "Summon Creatures",
    "Nether Step": "Teleport",
    "Fey Fade": "Teleport",
    "Cursed Gaze": "Turn Start Aura Save",
    "Maddening Voices": "Turn Start Aura Save",
    "Bravery": "Brave",
    "Piper at the Gate": "Summon Creatures",
    "Ember Flame": "Illumination",
    "Natural Light": "Illumination",
    // Tome of Beasts 1
    "Danger Sense": "Ability Save Advantage",
    "Darkness Hypersensitivity": "Sunlight Sensitivity",
    "Desperate Hunger": "Bloodied Fury",
    "Divine Blessing": "Condition Save Advantage",
    "Divine Fists": "Chosen Damage Type",
    "Divine Weapons": "Chosen Damage Type",
    "Enchanted Weapons": "Chosen Damage Type",
    "Encourage Growth": "Placed Zone",
    "Essence of Rage": "Essence of Rage",
  };

  GENERIC_FEATURE_NAME_STARTS_WITH: Record<string, string> = {
    // a demon lord's or archdevil's sidebar of traits its cultists can gain
    "Cultists of ": "Cult Benefits",
    "Keen ": "Keen Senses",
    "Legendary Resistance": "Legendary Resistance",
    "Pack Tactics": "Pack Tactics",
    "Silvered ": "Silvered Weapon",
  };

  GENERIC_FEATURE_NAME_INCLUDES: Record<string, string> = {
    "Absorption": "Absorption",
    "Camouflage": "Camouflage",
  };

  GENERIC_ENRICHERS: Record<string, EnricherConstructor> = {
    "Absorption": MonsterEnrichers.Generic.Absorption,
    "Blood Frenzy": MonsterEnrichers.Generic.BloodFrenzy,
    "Ambusher": MonsterEnrichers.Generic.Ambusher,
    "Sorcery Points": MonsterEnrichers.Generic.SorceryPoints,
    "Metamagic Option": MonsterEnrichers.Generic.MetamagicOption,
    "Curl Up": MonsterEnrichers.Generic.CurlUp,
    "Shadow Blend": MonsterEnrichers.Generic.ShadowBlend,
    "Relentless Endurance": MonsterEnrichers.Generic.RelentlessEndurance,
    "Save Success Condition": MonsterEnrichers.Generic.SaveSuccessCondition,
    "Temporal Strike": MonsterEnrichers.Generic.TemporalStrike,
    "Three Heads": MonsterEnrichers.Generic.ThreeHeads,
    "Unyielding": MonsterEnrichers.Generic.Unyielding,
    "Aversion of Fire": MonsterEnrichers.Generic.AversionOfFire,
    "Hide Advantage": MonsterEnrichers.Generic.HideAdvantage,
    "Evil Eye": MonsterEnrichers.Generic.EvilEye,
    "Limited Flight": MonsterEnrichers.Generic.LimitedFlight,
    "Invisible in Water": MonsterEnrichers.Generic.InvisibleInWater,
    "Elusive": MonsterEnrichers.Generic.Elusive,
    "Rolled Damage Type": MonsterEnrichers.Generic.RolledDamageType,
    "Condition Save Disadvantage": MonsterEnrichers.Generic.ConditionSaveDisadvantage,
    "Spell Turning": MonsterEnrichers.Generic.SpellTurning,
    "Mounted Adept": MonsterEnrichers.Generic.MountedAdept,
    "Shadow Sword": MonsterEnrichers.Generic.ShadowSword,
    "Whirlwind of Sand": MonsterEnrichers.Generic.WhirlwindOfSand,
    "Throw": MonsterEnrichers.Generic.Throw,
    "Vigilant": MonsterEnrichers.Generic.Vigilant,
    "Grapple Instead": MonsterEnrichers.Generic.GrappleInstead,
    "Intoxicating Touch": MonsterEnrichers.Generic.IntoxicatingTouch,
    "Slaying Longbow": MonsterEnrichers.Generic.SlayingLongbow,
    "Tail Spike": MonsterEnrichers.Generic.TailSpike,
    "Save On Hit": MonsterEnrichers.Generic.SaveOnHit,
    "Next Attack Disadvantage": MonsterEnrichers.Generic.NextAttackDisadvantage,
    "Form Damage Type": MonsterEnrichers.Generic.FormDamageType,
    "Wounded Fury": MonsterEnrichers.Generic.WoundedFury,
    "Panpipes": MonsterEnrichers.Generic.Panpipes,
    "Creature Type Extra Damage": MonsterEnrichers.Generic.CreatureTypeExtraDamage,
    "Reduced Threat": MonsterEnrichers.Generic.ReducedThreat,
    "Minimum Armor Class": MonsterEnrichers.Generic.MinimumArmorClass,
    "Silvered Weapon": MonsterEnrichers.Generic.SilveredWeapon,
    "Brave": MonsterEnrichers.Generic.Brave,
    "Camouflage": MonsterEnrichers.Generic.Camouflage,
    "Dark Devotion": MonsterEnrichers.Generic.DarkDevotion,
    "Death Throes": MonsterEnrichers.Generic.DeathThroes,
    "Detect": MonsterEnrichers.Generic.Detect,
    "Duergar Resilience": MonsterEnrichers.Generic.DuergarResilience,
    "Echolocation": MonsterEnrichers.Generic.Echolocation,
    "Etherealness": MonsterEnrichers.Generic.Etherealness,
    "Fling": MonsterEnrichers.Generic.Fling,
    "Flammable": MonsterEnrichers.Generic.Flammable,
    "Displacement": MonsterEnrichers.Generic.Displacement,
    "Tree Stride": MonsterEnrichers.Generic.TreeStride,
    "Rock Catching": MonsterEnrichers.Generic.RockCatching,
    "Ignores Difficult Terrain": MonsterEnrichers.Generic.IgnoresDifficultTerrain,
    "Leadership": MonsterEnrichers.Generic.Leadership,
    "Martial Role": MonsterEnrichers.Generic.MartialRole,
    "Shell Defense": MonsterEnrichers.Generic.ShellDefense,
    "Shield": MonsterEnrichers.Generic.Shield,
    "Condition Save Advantage": MonsterEnrichers.Generic.ConditionSaveAdvantage,
    "Curse Cross Reference": MonsterEnrichers.Generic.CurseCrossReference,
    "Check Save Advantage": MonsterEnrichers.Generic.CheckSaveAdvantage,
    "Ability Save Advantage": MonsterEnrichers.Generic.AbilitySaveAdvantage,
    "Vicious Mockery": MonsterEnrichers.Generic.ViciousMockery,
    "Command Ally": MonsterEnrichers.Generic.CommandAlly,
    "Up To Targets": MonsterEnrichers.Generic.UpToTargets,
    "Heated Body": MonsterEnrichers.Generic.HeatedBody,
    "Gnome Cunning": MonsterEnrichers.Generic.GnomeCunning,
    "Lance": MonsterEnrichers.Generic.Lance,
    "Resilience": MonsterEnrichers.Generic.Resilience,
    "Skulker": MonsterEnrichers.Generic.Skulker,
    "Surprise Attack": MonsterEnrichers.Generic.SurpriseAttack,
    "Possession": MonsterEnrichers.Generic.Possession,
    "Pounce": MonsterEnrichers.Generic.Pounce,
    "Rampage": MonsterEnrichers.Generic.Rampage,
    "Sneak Attack": MonsterEnrichers.Generic.SneakAttack,
    "Spell Reflection": MonsterEnrichers.Generic.SpellReflection,
    "Taunt": MonsterEnrichers.Generic.Taunt,
    "Ability Drain": MonsterEnrichers.Generic.AbilityDrain,
    "Rises Under Control": MonsterEnrichers.Generic.RisesUnderControl,
    "Burning Rider": MonsterEnrichers.Generic.BurningRider,
    "Whirlwind": MonsterEnrichers.Generic.Whirlwind,
    "Aerial Defense": MonsterEnrichers.Generic.AerialDefense,
    "Bone Blade": MonsterEnrichers.Generic.BoneBlade,
    "Feline Agility": MonsterEnrichers.Generic.FelineAgility,
    "Dwarven Resilience": MonsterEnrichers.Generic.DwarvenResilience,
    "Evasion": MonsterEnrichers.Generic.Evasion,
    "Fey Ancestry": MonsterEnrichers.Generic.FeyAncestry,
    "Grappler": MonsterEnrichers.Generic.Grappler,
    "Improved Critical": MonsterEnrichers.Generic.ImprovedCritical,
    "Invisibility": MonsterEnrichers.Generic.Invisibility,
    "Keen Senses": MonsterEnrichers.Generic.KeenSenses,
    "Lair Actions": MonsterEnrichers.Generic.LairActions,
    "Legendary Resistance": MonsterEnrichers.Generic.LegendaryResistance,
    "Shape-Shift": MonsterEnrichers.Generic.ShapeShift,
    "Magic Resistance": MonsterEnrichers.Generic.MagicResistance,
    "Mask of the Wild": MonsterEnrichers.Generic.MaskOfTheWild,
    "Mental Fortitude": MonsterEnrichers.Generic.MentalFortitude,
    "Pack Tactics": MonsterEnrichers.Generic.PackTactics,
    "Petrifying Gaze": MonsterEnrichers.Generic.PetrifyingGaze,
    "Reckless": GenericEnrichers.RecklessAttack,
    "Reversal of Fortune": MonsterEnrichers.Generic.ReversalOfFortune,
    "Slowing Breath": MonsterEnrichers.Generic.SlowingBreath,
    "Suave Defense": MonsterEnrichers.Generic.SuaveDefense,
    "Sunlight Sensitivity": MonsterEnrichers.Generic.SunlightSensitivity,
    "Sure-Footed": MonsterEnrichers.Generic.SureFooted,
    "Turn Resistance": MonsterEnrichers.Generic.TurnResistance,
    "Two Heads": MonsterEnrichers.Generic.TwoHeads,
    "Uncanny Dodge": GenericEnrichers.UncannyDodge,
    "Illumination": MonsterEnrichers.Generic.Illumination,
    "Weakening Breath": MonsterEnrichers.Generic.WeakeningBreath,
    "Aberrant Ground": MonsterEnrichers.Generic.AberrantGround,
    "Antimagic Cone": MonsterEnrichers.Generic.AntimagicCone,
    "Falling Resistance": MonsterEnrichers.Generic.FallingResistance,
    "Ignore Damage Resistance": MonsterEnrichers.Generic.IgnoreDamageResistance,
    "Placed Zone": MonsterEnrichers.Generic.PlacedZone,
    "Summon Creatures": MonsterEnrichers.Generic.SummonCreatures,
    "Turn Start Aura Save": MonsterEnrichers.Generic.TurnStartAuraSave,
    "Lordly Presence": MonsterEnrichers.Generic.LordlyPresence,
    "War Cry": MonsterEnrichers.Generic.WarCry,
    "Bolster": MonsterEnrichers.Generic.Bolster,
    "Fortify": MonsterEnrichers.Generic.Fortify,
    "Rally": MonsterEnrichers.Generic.Rally,
    "Parry": MonsterEnrichers.Generic.Parry,
    "Protection": MonsterEnrichers.Generic.Protection,
    "Riposte": MonsterEnrichers.Generic.Riposte,
    "Counterattack": MonsterEnrichers.Generic.Counterattack,
    "Freeze": MonsterEnrichers.Generic.Freeze,
    "Fear of Fire": MonsterEnrichers.Generic.FearOfFire,
    "Eldritch Restoration": MonsterEnrichers.Generic.EldritchRestoration,
    "Hellish Restoration": MonsterEnrichers.Generic.HellishRestoration,
    "Spirit Jar": MonsterEnrichers.Generic.SpiritJar,
    "Undead Restoration": MonsterEnrichers.Generic.UndeadRestoration,
    "Darklord Restoration": MonsterEnrichers.Generic.DarklordRestoration,
    "X-Ray Scanning": MonsterEnrichers.Generic.XRayScanning,
    "Bloodied Fury": MonsterEnrichers.Generic.BloodiedFury,
    "Iron Scent": MonsterEnrichers.Generic.IronScent,
    "Life Suppression": MonsterEnrichers.Generic.LifeSuppression,
    "Reflective Carapace": MonsterEnrichers.Generic.ReflectiveCarapace,
    "Berserk": MonsterEnrichers.Generic.Berserk,
    "Maneuver": MonsterEnrichers.Generic.Maneuver,
    "Adhesive": MonsterEnrichers.Generic.Adhesive,
    "Shadow Escape": MonsterEnrichers.Generic.ShadowEscape,
    "Barbed Hide": MonsterEnrichers.Generic.BarbedHide,
    "Basic Actions": MonsterEnrichers.Generic.BasicActions,
    "Attach": MonsterEnrichers.Generic.Attach,
    "Crush": MonsterEnrichers.Generic.Crush,
    "Sticky Shield": MonsterEnrichers.Generic.StickyShield,
    "Sticky Net": MonsterEnrichers.Generic.StickyNet,
    "Prone Deficiency": MonsterEnrichers.Generic.ProneDeficiency,
    "Energy Drain": MonsterEnrichers.Generic.EnergyDrain,
    "Deflect Missile": MonsterEnrichers.Generic.DeflectMissile,
    "Animal Spirit": MonsterEnrichers.Generic.AnimalSpirit,
    "Hunger of Yeenoghu": MonsterEnrichers.Generic.HungerOfYeenoghu,
    "Sharpened Beak": MonsterEnrichers.Generic.SharpenedBeak,
    "Fey Melody": MonsterEnrichers.Generic.FeyMelody,
    "Cataclysmic Event": MonsterEnrichers.Generic.CataclysmicEvent,
    "Vampire Weakness": MonsterEnrichers.Generic.VampireWeakness,
    "Living Shadow": MonsterEnrichers.Generic.LivingShadow,
    "Beast of Burden": MonsterEnrichers.Generic.BeastOfBurden,
    "Confer Fire Resistance": MonsterEnrichers.Generic.ConferFireResistance,
    "Consume Life": MonsterEnrichers.Generic.ConsumeLife,
    "Grapple Conditions": MonsterEnrichers.Generic.GrappleConditions,
    "Damage Aura": MonsterEnrichers.Generic.DamageAura,
    "Transforms Into": MonsterEnrichers.Generic.TransformsInto,
    "Damage Reduction": MonsterEnrichers.Generic.DamageReduction,
    "Observer Check": MonsterEnrichers.Generic.ObserverCheck,
    "Staged Save": MonsterEnrichers.Generic.StagedSave,
    "Infernal Wound": MonsterEnrichers.Generic.InfernalWound,
    "Ongoing Damage": MonsterEnrichers.Generic.OngoingDamage,
    "Cast Failed Save": MonsterEnrichers.Generic.CastFailedSave,
    "Status Rider": MonsterEnrichers.Generic.StatusRider,
    "Foul": MonsterEnrichers.Generic.Foul,
    "Weight of Ages": MonsterEnrichers.Generic.WeightOfAges,
    "Weight of Wings": MonsterEnrichers.Generic.WeightOfWings,
    "Ally Buff Aura": MonsterEnrichers.Generic.AllyBuffAura,
    "Teleport": MonsterEnrichers.Generic.Teleport,
    "Ends Inside Damage": MonsterEnrichers.Generic.EndsInsideDamage,
    "Arcane Spear": MonsterEnrichers.Generic.ArcaneSpear,
    "Desiccating Breath": MonsterEnrichers.Generic.DesiccatingBreath,
    "Disorienting Breath": MonsterEnrichers.Generic.DisorientingBreath,
    "Spectral Dagger": MonsterEnrichers.Generic.SpectralDagger,
    "Cult Benefits": MonsterEnrichers.Generic.CultBenefits,
    "Self Resistance": MonsterEnrichers.Generic.SelfResistance,
    "Grant Resistance": MonsterEnrichers.Generic.GrantResistance,
    "Form Resistance": MonsterEnrichers.Generic.FormResistance,
    "Vulnerability Aura": MonsterEnrichers.Generic.VulnerabilityAura,
    "Chosen Damage Type": MonsterEnrichers.Generic.ChosenDamageType,
    "Essence of Rage": MonsterEnrichers.Generic.EssenceOfRage,
    "Brutal Critical": MonsterEnrichers.Generic.BrutalCritical,
    "Cast Healing": MonsterEnrichers.Generic.CastHealing,
    "Concentration Advantage": MonsterEnrichers.Generic.ConcentrationAdvantage,
    "Concentration Disadvantage Aura": MonsterEnrichers.Generic.ConcentrationDisadvantageAura,
    "Marked Target": MonsterEnrichers.Generic.MarkedTarget,
    "Next Attack Advantage": MonsterEnrichers.Generic.NextAttackAdvantage,
  };

  FALLBACK_ENRICHERS: Record<string, EnricherConstructor> = {};

  ENRICHERS: Record<string, Record<string, EnricherConstructor>> = {
    Generic: this.GENERIC_ENRICHERS,
    "Conjured Animals": { "Pack Damage": MonsterEnrichers.ConjuredAnimals.PackDamage },
    "Conjured Air Elemental": { "Air Element": MonsterEnrichers.ConjuredElemental.ElementDamage },
    "Conjured Earth Elemental": { "Earth Element": MonsterEnrichers.ConjuredElemental.ElementDamage },
    "Conjured Fire Elemental": { "Fire Element": MonsterEnrichers.ConjuredElemental.ElementDamage },
    "Conjured Water Elemental": { "Water Element": MonsterEnrichers.ConjuredElemental.ElementDamage },
    "Conjured Fey": { "Psychic Attack": MonsterEnrichers.ConjuredFey.PsychicAttack },
    "Construct Spirit (Stone)": {
      "Stony Lethargy (Stone Only)": MonsterEnrichers.SummonConstruct.StonyLethargy,
    },
    "Giant Insect": {
      "Poison Jab": MonsterEnrichers.GiantInsect.PoisonJab,
      "Venomous Spew (Centipede Only)": MonsterEnrichers.GiantInsect.VenomousSpew,
    },
    "Laeral Silverhand": {
      "Spellfire": MonsterEnrichers.LaeralSilverhand.Spellfire,
    },
    "Ogrémoch": {
      "Illuminating Crystals": MonsterEnrichers.Ogremoch.IlluminatingCrystals,
    },
    "Vladimir Horngaard": {
      "+2 Greatsword": MonsterEnrichers.VladimirHorngaard.Greatsword,
    },
    "Clay Golem": {
      "Haste (Recharge 5\u20136)": MonsterEnrichers.ClayGolem.Haste,
    },
    "EldritchCannon": {
      "Force Ballista": MonsterEnrichers.EldritchCannon.ForceBallista,
      "Flamethrower": MonsterEnrichers.EldritchCannon.Flamethrower,
      "Protector": MonsterEnrichers.EldritchCannon.Protector,
      "Explosive Force Ballista": MonsterEnrichers.EldritchCannon.ForceBallista,
      "Explosive Flamethrower": MonsterEnrichers.EldritchCannon.Flamethrower,
      "Explosive Protector": MonsterEnrichers.EldritchCannon.Protector,
    },
    "Beholder Zombie": {
      "Eye Ray": MonsterEnrichers.Beholder.EyeRays,
      "Eye Rays": MonsterEnrichers.Beholder.EyeRays,
    },
    "Xanathar (Beholder)": {
      "Eye Ray": MonsterEnrichers.Beholder.EyeRays,
      "Eye Rays": MonsterEnrichers.Beholder.EyeRays,
    },
    "Xanathar": {
      "Eye Ray": MonsterEnrichers.Beholder.EyeRays,
      "Eye Rays": MonsterEnrichers.Beholder.EyeRays,
    },
    "Spectator": {
      "Eye Rays": MonsterEnrichers.Beholder.EyeRays,
    },
    "Death Tyrant": {
      // the legendary "Eye Ray" (use one random ray) has no ray table of its own to carve up
      "Eye Rays": MonsterEnrichers.Beholder.EyeRays,
    },
    // "This damage ignores resistance to Piercing damage"; "Tail" is too common a name for the generic map
    "Succulent Dragon": {
      "Tail": MonsterEnrichers.Generic.IgnoreDamageResistance,
    },
    "Dullahan": {
      "Headless Wail (Costs 2 Actions)": MonsterEnrichers.Dullahan.HeadlessWail,
      "Headless Summoning (Recharges After A Short Or Long Rest)": MonsterEnrichers.Dullahan.HeadlessSummoning,
    },
    "Spiritual Weapon": {
      "Move and Attack": MonsterEnrichers.SpiritualWeapon.Attack,
    },
    "Venom Troll": {
      "Venom Spray": MonsterEnrichers.VenomTroll.VenomSpray,
      "Venom Spray (Recharge 6)": MonsterEnrichers.VenomTroll.VenomSpray,
    },
    // "+2 Warhammer" has no class name of its own
    "Horgar Steelshadow V": {
      "+2 Warhammer": MonsterEnrichers.HorgarSteelshadowV.Warhammer,
    },
  };
}
