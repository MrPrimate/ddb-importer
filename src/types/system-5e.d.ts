export {};

global {

  type T5eRulesVersion = "2014" | "2024";

  type T5eAbilityLongNames = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";

  type T5eAbility = "str" | "dex" | "con" | "int" | "wis" | "cha";

  type TAll5eActorDocuments = I5ePCData | I5eMonsterData | I5eVehicleData;

  type TAll5eItemDocuments = I5ePCItem | I5eMonsterItem | I5eVehicleItem;

  type TAll5eDocuments = TAll5eActorDocuments | TAll5eItemDocuments;

  type TDDBItemImporterDocument = TAll5eDocuments | I5eTableData;

  type T5eCompendiumDocuments = TDDBItemImporterDocument | I5eMacroData;

  type TDistanceUnit = "" | "ft" | "mi" | "self" | "touch" | "spec" | "any";

  type TActivationCost = "none"
    | "action"
    | "bonus"
    | "reaction"
    | "minute"
    | "hour"
    | "day"
    | "longRest"
    | "shortRest"
    | "encounter"
    | "turnStart"
    | "turnEnd"
    | "legendary"
    | "mythic"
    | "lair"
    | "crew"
    | "special";

  type TTarget = ""
    | "ally"
    | "any"
    | "creature"
    | "creatureOrObject"
    | "enemy"
    | "object"
    | "self"
    | "space"
    | "willing";

  type TTemplate = ""
    | "circle"
    | "cone"
    | "cube"
    | "cylinder"
    | "radius"
    | "line"
    | "ring"
    | "sphere"
    | "square"
    | "wall";

  type TDurationUnit = "" | "inst" | "spec" | "disp" | "dstr" | "perm" | "turn" | "round" | "minute" | "hour" | "day" | "month" | "year";

  type TActorSizes = "tiny" | "sm" | "med" | "lg" | "huge" | "grg";

  type TCreatureTypes = "aberration" | "beast" | "celestial" | "construct" | "dragon" | "elemental" | "fey" | "fiend" | "giant" | "humanoid" | "monstrosity" | "ooze" | "plant" | "undead";

  type TWeaponProperties = "ada" | "amm" | "fin" | "fir" | "foc" | "hvy" | "lgt" | "lod" | "mgc" | "rch" | "rel" | "ret" | "sil" | "spc" | "thr" | "two" | "ver" | "burstfire" | "hafted" | "momentum" | "armorpiercing" | "blackpowder" | "cumbersome" | "magazine" | "repeater" | "double" | "damage";

  type TConsumableProperties = "mgc";

  type TContainerProperties = "mgc" | "weightlessContents";

  type TEquipmentProperties = "ada" | "foc" | "mgc" | "stealthDisadvantage";

  type TSpellProperties = "vocal" | "somatic" | "material" | "concentration" | "ritual";

  type TToolProperties = "foc" | "mgc";

  type TFeatProperties = "mgc" | "trait";

  /** A recovery period, or a scale value whose `period` dnd5e reads at prepare time ("@scale.bard.recovery"). */
  type TLimitedUsePeriod = "" | "lr" | "sr" | "day" | "dawn" | "dusk" | "initiative" | "turnStart" | "turnEnd" | "turn" | "recharge"
    | `@scale.${string}`;

  interface I5eSystemBaseDocumentData {
    _id?: string;
    name: string;
    type: string;
    img?: string;
    flags?: Record<string, any>;
    effects?: I5eEffectData[];
    folder?: string | null;
    sort?: number;
    ownership?: IFoundryOwnership;
    _stats?: I5eDocumentStats;
    uuid?: string;
  }

  interface I5eDocumentStats {
    systemId?: string;
    systemVersion?: string;
    coreVersion?: string;
    compendiumSource?: string | null;
    duplicateSource?: string | null;
    exportSource?: string | null;
    lastModifiedBy?: string | null;
  }

  // ---- Source ---------------------------------------------------------------
  interface I5eSourceInfo {
    book?: string;
    custom?: string;
    id?: number;
    license?: string;
    page?: string;
    rules?: T5eRulesVersion | null;
    revision?: number;
    sourceCategoryId?: number;
  }

  // ---- Damage parts ---------------------------------------------------------

  interface I5eDamageScaling {
    mode?: string;
    number?: number | null;
    formula?: string;
  }

  interface I5eDamageCustom {
    enabled: boolean;
    formula: string;
  }

  export type I5eDamageType = "acid" | "bludgeoning" | "cold" | "fire" | "force" | "lightning" | "necrotic" | "piercing" | "poison" | "psychic" | "radiant" | "slashing" | "thunder" | string;

  interface I5eDamagePart {
    number?: number | null;
    denomination?: number | null;
    bonus?: string;
    types?: I5eDamageType[];
    custom?: I5eDamageCustom;
    /** dnd5e 6.0 - raw dice-modifier suffixes appended to the die term, e.g. ["min2", "r<2"]. Preferred over custom-formula hacks. */
    modifiers?: string[];
    scaling?: I5eDamageScaling;
  }

}
