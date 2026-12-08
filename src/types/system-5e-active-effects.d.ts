import { STATUSES } from "../config/dictionary/effects/data";
import { DAE_SPECIAL_DURATIONS } from "../parser/enrichers/effects/EffectGenerator";

export {};

global {

  /**
   * Foundry v14 core change types plus the dnd5e 6.0 "rule" change types.
   * For rule types (`dnd5e.*`) the change `key` is a rule category, not a data path:
   * `d20`, `attack`, `check`, `save`, `damage`, `healing`.
   */
  type TActiveEffectChangeType = "custom" | "multiply" | "add" | "subtract" | "downgrade" | "upgrade" | "override"
    | T5eRollChanges
    | TDamageApplicationChangeType
    | "ac5e";
  /**
   * dnd5e 6.1 damage application rules: key `damage`, value a damage type or `ALL`. Only emit them
   * through `ChangeHelper.damageApplicationChanges`, which drops them on 6.0.
   */
  type TDamageApplicationChangeType = "dnd5e.damage.downgrade" | "dnd5e.damage.ignore.immunity"
    | "dnd5e.damage.ignore.resistance" | "dnd5e.damage.ignore.vulnerability";
  type TDamageApplicationRule = "resistance" | "immunity" | "vulnerability" | "downgrade";
  type T5eRollChanges = "dnd5e.bonus" | "dnd5e.advantage" | "dnd5e.minimum" | "dnd5e.maximum";
  type TActiveEffectChangePhase = "initial" | "final";
  /** Rule categories accepted as the `key` of a `dnd5e.*` rule change. */
  type TRuleChangeCategory = "d20" | "attack" | "check" | "save" | "damage" | "healing";
  /**
   * One clause of a dnd5e 6.0 FiltersField (`conditions`): `k` is a dot path into the check data,
   * `v` the comparison value and `o` the operator, defaulting to `exact`. Comparison operators are
   * lowercase (`in`, `gte`, `has`...); the array combinators (`AND`, `OR`, `NOT`...) are uppercase
   * and take further filters as `v`.
   */
  interface IEffectChangeFilter {
    k?: string;
    v?: unknown;
    o?: string;
  }
  type TEffectDurationUnit = "years" | "months" | "days" | "hours" | "minutes" | "seconds" | "rounds" | "turns";
  /** Core combat-edge expiries. */
  type TEffectDurationExpiry = "turnStart" | "turnEnd" | "roundStart" | "roundEnd" | "combatStart" | "combatEnd";
  /** dnd5e 6.0 durationless expiries - the system forces `duration.value` null for these. */
  type TEffectDurationlessExpiry = "shortRest" | "longRest";
  /** dnd5e 6.0 pseudo expiries - evaluated live against the source/target actor's turn edges. */
  type TEffectPseudoExpiry = "sourceStart" | "sourceEnd" | "targetStart" | "targetEnd";
  /** Everything accepted in `duration.expiry` under dnd5e 6.0. */
  type T5eEffectExpiry = TEffectDurationExpiry | TEffectDurationlessExpiry | TEffectPseudoExpiry;
  type TDAEEffectExpiryTypes = T5eEffectExpiry;
  type TEffectShowIcon = 0 | 1 | 2; // NEVER | CONDITIONAL | ALWAYS

  /**
   * One `system.attributes.ac.formulas` entry as an object change value (Foundry 14 change values
   * are an AnyField). dnd5e skips a formula whose boolean `armored`/`shielded` disagrees with the
   * equipped gear; a plain string formula leaves both null and applies with or without armor.
   */
  interface I5eACFormulaChangeValue {
    formula: string;
    armored?: boolean | null;
    shielded?: boolean | null;
    label?: string;
  }

  interface IActiveEffectChangeData {
    _id?: string;
    key: string;
    type: TActiveEffectChangeType;
    /** A uses recovery list is a real array: Foundry 14 casts a JSON string onto one array element. */
    value: string | number | null | I5eACFormulaChangeValue | I5eSystemLimitedUsesRecovery[];
    phase?: TActiveEffectChangePhase;
    priority?: number;
    /** dnd5e 6.0 FiltersField - JSON string, e.g. `{"k":"roll.attack.type","v":"melee"}`. Keep simple; shape in flux upstream. */
    conditions?: string;
    /** dnd5e 6.0 - resolve roll data references in `value` at transfer time against origin or target. */
    replacement?: "" | "origin" | "target";
  }

  /** An AC5E change. Only `ChangeHelper.ac5eChange` produces one. */
  interface IAC5eActiveEffectChangeData extends IActiveEffectChangeData {
    type: "ac5e";
  }

  /**
   * Tokens only DAE can express - usage counts and triggers. This is the ONLY
   * union enricher hints may use: turn-edge tokens are natively covered by
   * `duration.expiry` and are banned from `flags.dae.specialDuration`.
   */
  type TDAEOnlySpecialDuration = typeof DAE_SPECIAL_DURATIONS[number];

  type TDAESpecialDuration =
    // for pre v6 data only (legacy flags read back from old imports)
    | TDAEEffectExpiryTypes
    | "turnStartSource"
    | "turnEndSource"
    // Turn/Combat timing
    | TDAEOnlySpecialDuration;

  type TEffectType = "base" | "condition" | "enchantment";

  interface IDDBStandaloneEffectParent {
    name: string;
    /** Folder type label key, see DDBEffectImporter.PARENT_TYPES (e.g. "spell", "classFeature", "monsterFeature"). */
    type: string;
    bookCode: string | null;
    isLegacy: boolean;
  }

  /** dnd5e 6.0 (#7302) structured origin; the system derives the legacy `origin` string from these at preparation. */
  interface I5eEffectSystemOrigin {
    activity?: string;
    actor?: string;
    behavior?: string;
    effect?: string;
    item?: string;
    /** Chat message the effect was applied from (dnd5e #7155, runtime-stamped by the chat tray / enchant activity). */
    message?: string;
    /** Transform profile id (DocumentIdField, not a uuid). */
    profile?: string;
  }

  /** `type: "base"` system data (dnd5e 6.0 BaseEffectData). */
  interface I5eEffectSystem {
    changes?: IActiveEffectChangeData[];
    origin?: I5eEffectSystemOrigin;
    /** Effect-level FiltersField JSON - limits when the whole effect applies. */
    conditions?: string;
    /** Suppressed under antimagic; migration sets true for effects from spells/scrolls/mgc items. */
    magical?: boolean;
    /** Extra statuses applied alongside this effect. Replaces `flags.dnd5e.riders.statuses` (migrated). */
    rider?: {
      statuses?: string[];
    };
  }

  /**
   * `type: "condition"` system data (dnd5e 6.0 ConditionData). It shares the common effect data model, so
   * `changes` carry the extended `_id` / `conditions` / `replacement` fields, but the model deletes `origin`
   * from its schema - writing `system.origin` on a condition drops it silently. There is no effect-level
   * `conditions`, `magical` or `rider` either; only `CONFIG.statusEffects[status].riders` apply.
   */
  interface I5eConditionEffectSystem {
    changes?: IActiveEffectChangeData[];
    /** Condition level for levelled conditions (Exhaustion); clamped to `CONFIG.DND5E.conditionTypes[type].levels`. */
    level?: number | null;
    /** The primary status id, e.g. "exhaustion". */
    type?: string;
  }

  /**
   * `type: "enchantment"` system data (dnd5e 6.0 EnchantmentData). The schema is the common effect data model
   * plus `magical`; it has NO effect-level `conditions` field, so restrict an enchantment through the enchant
   * activity's own restriction or through change-level `conditions`.
   */
  interface I5eEnchantmentEffectSystem {
    changes?: IActiveEffectChangeData[];
    origin?: I5eEffectSystemOrigin;
    /** Defaults to true for enchantments. */
    magical?: boolean;
  }

  type T5eEffectSystem = I5eEffectSystem | I5eConditionEffectSystem | I5eEnchantmentEffectSystem;

  export interface I5eEffectData {
    _id?: string;
    type?: TEffectType;
    origin?: string;
    img?: string;
    name?: string;
    statuses?: typeof STATUSES;
    system?: T5eEffectSystem;
    duration?: IEffectDuration;
    start?: IEffectStartData | null;
    tint?: string;
    transfer?: boolean;
    disabled?: boolean;
    showIcon?: TEffectShowIcon;
    /** Compendium folder id, only set on standalone effects bound for the effects compendium. */
    folder?: string | null;
    flags?: {
      auraeffects?: IDDBAuraEffects;
      dae?: {
        selfTarget?: boolean;
        selfTargetAlways?: boolean;
        macroRepeat?: "startEndEveryTurn" | "startEveryTurn" | "endEveryTurn" | "startEndTurn" | "startTurn" | "endTurn" | string;
        transfer?: boolean;
        stackable?: string;
        specialDuration?: TDAESpecialDuration[];
        armorEffect?: boolean;
        /** How DAE 14.6+ fills an applied effect's @ references: "dnd5e" keeps them for the target, "legacy" takes the user's. */
        applicationMode?: "dnd5e" | "legacy" | "default";
      };
      ddbimporter?: {
        /** Native aura stacking identity; bestFormula uses the originating actor's roll data. */
        aura?: {
          bestFormula: string;
          overrideName: string;
        };
        infusion?: boolean;
        disabled?: boolean;
        characterEffect?: boolean;
        /** Set on standalone (compendium) effects: the document that declared the effect, used for compendium folders. */
        parent?: IDDBStandaloneEffectParent;
        /** Set on an embedded effect applied from a compendium copy: that copy's id, resolved to its uuid at import (DDBEffectImporter). */
        standaloneOrigin?: string;
        /** Set on an applied enchantment: the compendium host item, its enchant activity and the profile id, resolved at import (DDBEffectImporter). */
        enchantmentOrigin?: {
          itemId: string;
          activityId: string;
          profileId: string;
        };
        entityTypeId?: string | null;
        itemId?: string | null;
        effectOnSave?: boolean;
        activityRiders?: string[];
        effectRiders?: string[];
        itemRiders?: string[];
        /** A coating enchantment's limits per item type it coats (hooks/init/coatingEnchantment.ts). */
        coating?: Record<string, { maxQuantity?: number; damageTypes?: string[] }>;
        /** Kept off the usage card while the item's magic is unavailable (hooks/init/magicEffectGate.ts). */
        requireMagic?: boolean;
        effectIdLevel?: {
          min?: number | null;
          max?: number | null;
        };
        /** Keeps the effect off every activity at import; something else applies it (CastLevelRider). */
        noeffect?: boolean | null;
      };
      dnd5e?: {
        /** Legacy enchantment marker - 6.0 migrates it to `type: "enchantment"`; prefer setting the document `type` directly. */
        type?: string;
        /** Legacy rider statuses - 6.0 migrates to `system.rider.statuses`; prefer the system path. */
        riders?: {
          statuses?: string[];
        };
        // [key: string]: any;
        spellLevel?: number;
        /** Profile id of the enchant activity profile that applied this enchantment. */
        enchantmentProfile?: string;
      };
      "midi-qol"?: {
        forceCEOff?: boolean;
      };
      core?: Record<string, unknown>;
      // [key: string]: any;
    };
    description?: string;
  }

  interface IEffectModules {
    hasCore: boolean;
    hasMonster: boolean;
    daeInstalled: boolean;
    midiQolInstalled: boolean;
    tokenMagicInstalled: boolean;
    auraeffectsInstalled: boolean;
    autoAnimationsInstalled: boolean;
    catInstalled: boolean;
    vision5eInstalled: boolean;
    ac5eInstalled: boolean;
  }

  interface IEffectDuration {
    /** Leave null (with a duration-supporting expiry) to inherit the activity's duration on application. */
    value?: number | null;
    units?: TEffectDurationUnit | null;
    expiry?: T5eEffectExpiry | null;
    expired?: boolean | null;
  }

  interface IEffectStartData {
    combat?: string | null;
    combatant?: string | null;
    initiative?: number;
    round?: number;
    turn?: number;
    time?: number;
  }

  interface IStatusConditionEffectOptions {
    text?: string | null;
    status?: any;
    nameHint?: string | null;
    flags?: any;
  }

  interface IStatusEffectOptions {
    ddbDefinition?: any;
    foundryItem?: any;
    labelOverride?: string;
  }

  interface ISimpleConditionOptions {
    disabled?: boolean;
    transfer?: boolean;
  }

}
