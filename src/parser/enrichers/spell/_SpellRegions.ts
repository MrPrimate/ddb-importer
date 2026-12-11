import DDBEnricherData from "../data/DDBEnricherData";
import { MOVEMENT_EVENTS } from "../data/RegionBuilders";
import { activityActivation, activitySave, durationPatch, rangePatch, specialActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Builders for spells whose area keeps rolling after the cast. Two shapes, chosen by whether the
 * rules roll anything as the spell is cast:
 *
 * - They do: the parsed save stays the cast, and `ongoingClone` duplicates it as the free
 *   "Ongoing Save" the region fires. The clone must place no region of its own.
 * - They do not: `castPlacer` turns the cast into a slot-spending utility that only places the
 *   area, and `ongoingTrigger` builds the roll as a free sibling. Its save, damage and upcast
 *   scaling are left to the spell parser, which reads them from DDB, so nothing is restated here.
 *   `ongoingAttack` is the same sibling for a spell that attacks instead, and `movementDamage`
 *   the one for damage per 5 feet moved, which a region can only offer once per movement.
 */

// the target builders are shared with every other enricher kind; spell enrichers take them from here
export { MOVEMENT_EVENTS, area, emanation } from "../data/RegionBuilders";

interface IOngoingTrigger {
  name?: string;
  condition: string;
  /** "creature", "ally" or "enemy", relative to the caster; the region takes these dispositions. */
  affects?: TTarget;
  /** A roll with no save ("takes 2d8 radiant damage"). */
  noSave?: boolean;
  /** A save with no damage, when the spell's damage belongs to another moment. */
  noDamage?: boolean;
  /** Which of the spell's DDB damage parts this roll uses, by index, when the spell has several. */
  damageParts?: number[];
  /** The save ability, when it is not the one DDB records for the spell. */
  saveAbility?: string;
  /**
   * Effects it applies end with the caster's concentration on the spell: the use joins the running
   * concentration (ConcentrationFollowUp) instead of leaving them to expire on their own.
   */
  joinConcentration?: boolean;
  /** Keep the spell's duration (without concentration) rather than an instantaneous one; see `followUpBuild`. */
  keepSpellDuration?: boolean;
}

/**
 * The duration part of a follow-up's build. Either way using it must not begin concentration
 * again, which would end the spell's. An instantaneous duration suits a roll that only deals
 * damage; one that applies an effect keeps the spell's duration, because dnd5e gives a linked
 * effect with no expiry of its own the activity's duration, and an instantaneous one makes it
 * permanent.
 */
function followUpBuild(keepSpellDuration: boolean): IDDBActivityBuild {
  return keepSpellDuration
    ? { noConcentration: true }
    : { generateDuration: true, durationOverride: durationPatch({ units: "inst", concentration: false }) };
}

export const ONGOING = "Ongoing Save";

/** The cast as a utility that places the area and carries its behaviors. */
export function castPlacer(behaviors: I5eActivityBehavior[], data: Partial<I5eActivity> = {}): IDDBActivityData {
  return {
    name: "Cast",
    removeDamageParts: true,
    // what the area does to a creature belongs to the roll the region fires, not to the cast
    noeffect: true,
    data: { ...data, behaviors },
  };
}

/** The free roll a region fires against one token, for a spell that rolls nothing when cast. */
export function ongoingTrigger({
  name = ONGOING, condition, affects = "creature", noSave = false, noDamage = false, damageParts, saveAbility,
  joinConcentration = false,
  keepSpellDuration = false,
}: IOngoingTrigger): IDDBAdditionalActivity {
  const type = noSave
    ? (noDamage ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.DAMAGE)
    : DDBEnricherData.ACTIVITY_TYPES.SAVE;
  return {
    init: { name, type },
    build: {
      generateActivation: true,
      generateConsumption: false,
      ...followUpBuild(keepSpellDuration),
      generateTarget: true,
      generateSave: !noSave,
      generateDamage: !noDamage,
      ...(damageParts ? { partialDamageParts: damageParts } : {}),
      ...(saveAbility
        ? { saveOverride: activitySave({ ability: [saveAbility], calculation: "spellcasting" }) }
        : {}),
      noSpellslot: true,
      activationOverride: specialActivation(condition),
      targetOverride: targetPatch({ type: affects, count: "1", override: true }),
    },
    overrides: {
      data: {
        range: rangePatch({ units: "spec", override: true }),
        ...(joinConcentration ? { flags: { ddbimporter: { joinConcentration: true } } } : {}),
      },
    },
  };
}

/**
 * The cast-time save again, free and without a template, for the region to fire. It must not begin
 * concentration: pass the spell's own duration (`followUpDuration`) when the save applies an
 * effect, which then lasts as long as the spell; the default instantaneous duration suits a save
 * that only deals damage.
 */
export function ongoingClone(
  id: string, condition: string, name = ONGOING,
  duration: I5eActivityDuration = { override: true, units: "inst", concentration: false },
): IDDBAdditionalActivity {
  return {
    duplicate: true,
    id,
    overrides: {
      name,
      activationType: "special",
      activationCondition: condition,
      removeSpellSlotConsume: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        duration,
        range: rangePatch({ units: "spec", override: true }),
        target: targetPatch({ override: true }),
        behaviors: [],
      },
    },
  };
}

interface IOngoingAttack {
  name: string;
  condition: string;
  affects?: TTarget;
  /** "reaction" where the rules spend one; the region offers the card either way. */
  activation?: TActivationCost;
  /** Keep the spell's duration (without concentration); see `followUpBuild`. */
  keepSpellDuration?: boolean;
}

/** The free attack a region offers against one token; the dice and upcast scaling are DDB's. */
export function ongoingAttack({
  name, condition, affects = "enemy", activation = "special", keepSpellDuration = false,
}: IOngoingAttack): IDDBAdditionalActivity {
  return {
    init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK },
    build: {
      generateActivation: true,
      generateConsumption: false,
      ...followUpBuild(keepSpellDuration),
      generateTarget: true,
      generateAttack: true,
      generateDamage: true,
      noSpellslot: true,
      activationOverride: activityActivation({
        type: activation,
        value: activation === "special" ? null : 1,
        condition,
      }),
      targetOverride: targetPatch({ type: affects, count: "1", override: true }),
    },
    overrides: {
      noTemplate: true,
      data: { range: rangePatch({ units: "spec", override: true }) },
    },
  };
}

export const MOVEMENT_DAMAGE = "Movement Damage";


/**
 * Damage "for every 5 feet it travels". A region sees a movement, not its length, so this is
 * offered once per movement into or within the area and rolled once per 5 feet by hand. Core
 * splits a movement that crosses the boundary into a move-in segment and a move-within one, so
 * listening for both cards the entering movement twice; move-within alone covers it.
 */
export function movementBehavior(excludeSelf = false): I5eActivityBehavior {
  return DDBEnricherData.BehaviorHelper.activity({
    events: MOVEMENT_EVENTS,
    activityName: MOVEMENT_DAMAGE,
    oncePerTurn: false,
    ...(excludeSelf ? { excludeSelf: true } : {}),
  });
}

/** The roll `movementBehavior` fires; `damageParts` picks the DDB part when the spell has several. */
export function movementDamage(dice: string, damageParts?: number[]): IDDBAdditionalActivity {
  return ongoingTrigger({
    name: MOVEMENT_DAMAGE,
    condition: `Moves into or within the area (${dice} for every 5 feet moved)`,
    noSave: true,
    damageParts,
  });
}
