import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, durationPatch } from "../data/ActivityShapes";

/** The Hit Point Die sizes a character can hold. */
export const HIT_DIE_SIZES = [6, 8, 10, 12];

/** A follow-up activity's default activation: when the spell's text says. */
const FOLLOW_UP_ACTIVATION: I5eActivityActivation = { type: "special", value: 1, condition: "" };

/**
 * Spend `count` Hit Point Dice of one size with the spell slot, `perLevelCount` more per slot level
 * above the spell's own when `perLevel` is set.
 */
export function hitDieConsumption(die: number, count: number, perLevel: boolean, perLevelCount = 1): I5eActivityConsumption {
  return {
    spellSlot: true,
    scaling: {
      allowed: false,
      max: "",
    },
    targets: [
      {
        type: "hitDice",
        target: `d${die}`,
        value: `${count}`,
        scaling: {
          mode: perLevel ? "amount" : "",
          formula: perLevel ? `${perLevelCount}` : "",
        },
      },
    ],
  };
}

/**
 * Build fields for a follow-up activity that rolls dice spent when the spell was cast: no slot, no
 * consumption, an instantaneous duration (an inherited concentration duration would start a second
 * concentration and drop the spell) and the given activation.
 */
function followUpBuild(activation: I5eActivityActivation | null | undefined): IDDBActivityBuild {
  return {
    generateConsumption: false,
    noSpellslot: true,
    generateDuration: true,
    durationOverride: durationPatch({ units: "inst", concentration: false }),
    generateActivation: true,
    activationOverride: activation ?? FOLLOW_UP_ACTIVATION,
  };
}

/** Target and range build fields, set only when given. */
function targetBuild(target?: I5eActivityTarget | null, range?: I5eActivityRange | null): IDDBActivityBuild {
  return {
    ...(target ? { generateTarget: true, targetOverride: target } : {}),
    ...(range ? { generateRange: true, rangeOverride: range } : {}),
  };
}

interface IHitDieDamageOptions {
  /** activity name, suffixed with the die size */
  name: string;
  /** Hit Point Dice spent and rolled at the spell's base level */
  count: number;
  /** damage type */
  type: string;
  /** spend and roll one more die per slot level above the base */
  perLevel?: boolean;
  /** spend the dice (and the slot) when this activity is used */
  spend?: boolean;
  /** a spell attack that deals the dice on a hit, rather than a damage roll */
  attack?: boolean;
  /** the attack's type and classification, when they differ from the spell's own */
  attackData?: { type?: "melee" | "ranged"; classification?: "spell" | "weapon" };
  /** a saving throw of this ability against the damage, rather than a damage roll */
  save?: string;
  /** damage on a successful save */
  onSave?: "half" | "none" | "full";
  /** added to the Hit Point Dice roll, such as "@mod" */
  bonus?: string;
  /** further parts rolled with the Hit Point Dice */
  extraParts?: I5eDamagePart[];
  /** extra damage dealt with a hit, which doubles on a Critical Hit */
  allowCritical?: boolean;
  /** activation for a follow-up (`spend: false`); defaults to special */
  activation?: I5eActivityActivation | null;
  target?: I5eActivityTarget | null;
  range?: I5eActivityRange | null;
}

function hitDieActivityType({ attack, save }: { attack: boolean; save?: string }): IDDBActivityType {
  if (save) return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  if (attack) return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
}

/**
 * Activities for a blood magic spell paid in Hit Point Dice ("you must expend one Hit Point Die or
 * the spell automatically fails ... roll the Hit Point Dice expended"): one per die size, rolling
 * that many dice of the size. With `spend` the activity also spends those dice with the spell slot;
 * without it the activity is a later roll of dice spent when the spell was cast.
 */
export function hitDieDamageActivities({
  name, count, type, perLevel = false, spend = true, attack = false, attackData, save, onSave = "half",
  bonus = "", extraParts = [], allowCritical = false, activation, target, range,
}: IHitDieDamageOptions): IDDBAdditionalActivity[] {
  return HIT_DIE_SIZES.map((die) => ({
    init: {
      name: `${name} (d${die})`,
      type: hitDieActivityType({ attack, save }),
    },
    build: {
      generateAttack: attack,
      ...(attackData ? { attackData } : {}),
      generateSave: !!save,
      ...(save ? { saveOverride: activitySave({ ability: [save], calculation: "spellcasting" }) } : {}),
      ...(save ? { onSave } : {}),
      generateDamage: true,
      noeffect: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: count,
          denomination: die,
          bonus,
          type,
          scalingMode: perLevel ? "whole" : "none",
          scalingNumber: perLevel ? 1 : null,
        }),
        ...extraParts,
      ],
      ...(spend
        ? {
          generateConsumption: true,
          noSpellslot: false,
          consumptionOverride: hitDieConsumption(die, count, perLevel),
        }
        : followUpBuild(activation)),
      ...targetBuild(target, range),
    },
    // critical rides on the override, which sets it on whichever damage the activity ends up with
    overrides: {
      ...(spend ? {} : { noConsumeTargets: true, noSpellslot: true }),
      ...(allowCritical ? { allowCritical: true } : {}),
    },
  }));
}

/**
 * Activities spending Hit Point Dice of each size with the spell slot, for spells that roll them
 * later or not at all. `roll` adds a utility roll of the spent dice (plus `bonus`), named for what
 * the total sets.
 */
export function hitDieCastActivities({ count, perLevel = false, roll, target, range }: {
  count: number;
  perLevel?: boolean;
  roll?: { name: string; bonus?: string };
  target?: I5eActivityTarget | null;
  range?: I5eActivityRange | null;
}): IDDBAdditionalActivity[] {
  return HIT_DIE_SIZES.map((die) => ({
    init: {
      name: `Cast Spell (d${die})`,
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
    },
    build: {
      generateConsumption: true,
      consumptionOverride: hitDieConsumption(die, count, perLevel),
      ...(roll
        ? {
          generateRoll: true,
          rollOverride: {
            prompt: false,
            visible: true,
            name: roll.name,
            // a utility roll has no damage scaling, so the extra dice read the slot from roll data
            formula: `${perLevel ? `(${count} + @scaling.increase)` : count}d${die}${roll.bonus ? ` + ${roll.bonus}` : ""}`,
          },
        }
        : {}),
      ...targetBuild(target, range),
    },
  }));
}

/**
 * Activities for a spell that spends Hit Point Dice to heal ("expend and roll one Hit Point Die. You
 * regain Hit Points equal to the number rolled plus ..."): one per die size, spending that many
 * dice of the size with the slot and rolling them, plus `bonus`, as healing. `temp` grants the roll
 * as Temporary Hit Points instead, and `rollsPerDie` rolls each spent die more than once. Without
 * `spend` the heal is a follow-up rolling dice spent at the cast.
 */
export function hitDieHealActivities({
  name, count, bonus = "", perLevel = false, temp = false, rollsPerDie = 1, spend = true, activation, target, range,
}: {
  name: string;
  count: number;
  bonus?: string;
  perLevel?: boolean;
  temp?: boolean;
  rollsPerDie?: number;
  spend?: boolean;
  activation?: I5eActivityActivation | null;
  target?: I5eActivityTarget | null;
  range?: I5eActivityRange | null;
}): IDDBAdditionalActivity[] {
  return HIT_DIE_SIZES.map((die) => ({
    init: {
      name: `${name} (d${die})`,
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
    },
    build: {
      generateDamage: false,
      generateHealing: true,
      noeffect: true,
      healingPart: DDBEnricherData.basicDamagePart({
        number: count * rollsPerDie,
        denomination: die,
        bonus,
        type: temp ? "temphp" : "healing",
        scalingMode: perLevel ? "whole" : "none",
        scalingNumber: perLevel ? rollsPerDie : null,
      }),
      ...(spend
        ? {
          generateConsumption: true,
          consumptionOverride: hitDieConsumption(die, count, perLevel),
        }
        : followUpBuild(activation)),
      ...targetBuild(target, range),
    },
    ...(spend ? {} : { overrides: { noConsumeTargets: true, noSpellslot: true } }),
  }));
}

/** The per-die-size activity names for `name`, as the helpers above build them. */
export function hitDieActivityNames(name: string): string[] {
  return HIT_DIE_SIZES.map((die) => `${name} (d${die})`);
}
