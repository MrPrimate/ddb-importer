import DDBEnricherData from "../data/DDBEnricherData";
import { ACTOR_PROF_ATTACK_BONUS, itemActivityId } from "./_ItemActivities";
import { activityActivation, feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * A melee attack a worn item makes on its own ("make a melee weapon attack with the antlers. Add
 * your Proficiency Bonus and your Strength modifier to the attack roll"): a weapon-classified melee
 * attack with the wearer's ability and Proficiency Bonus (the item's own @prof term is 0 or doubled,
 * so the bonus adds the actor's and takes the item's away), against one creature within reach.
 */
export function wornMeleeAttack(
  name: string,
  { ability, damageParts = [], condition = "", activationType = "action", reach = "5", period, charges }: {
    ability: T5eActivityAttackAbility;
    /** item uses spent per attack */
    charges?: string;
    damageParts?: I5eDamagePart[];
    condition?: string;
    activationType?: TActivationCost;
    reach?: string;
    /** usable once per this period from the attack's own use */
    period?: TLimitedUsePeriod;
  },
): IDDBAdditionalActivity {
  const data: Partial<I5eActivity> = {
    attack: { ability, bonus: ACTOR_PROF_ATTACK_BONUS, flat: false, type: { value: "melee", classification: "weapon" } },
    damage: { includeBase: false, parts: damageParts },
    duration: instantDuration(),
  };
  if (period) data.uses = { spent: 0, max: "1", recovery: [{ period, type: "recoverAll", formula: "" }] };
  return {
    init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: itemActivityId(name) },
    build: {
      generateAttack: true,
      generateDamage: damageParts.length > 0,
      generateActivation: true,
      generateConsumption: false,
      generateRange: true,
      generateTarget: true,
      includeBaseDamage: false,
      damageParts,
      activationOverride: activityActivation({
        type: activationType,
        value: activationType === "special" ? null : 1,
        condition,
      }),
      rangeOverride: feetRange(reach),
      targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
    },
    overrides: {
      noConsumeTargets: !period && !charges,
      addActivityConsume: Boolean(period),
      addItemConsume: Boolean(charges),
      ...(charges ? { itemConsumeValue: charges } : {}),
      allowCritical: true,
      noeffect: true,
      requireMagic: true,
      data,
    },
  };
}

/**
 * Advantage on one ability's saving throws that applies only against some sources ("Constitution
 * saving throws to avoid Exhaustion from travel"): an AC5e opt-in on that ability's saves, and
 * without AC5e a disabled transfer effect to enable for a qualifying save.
 */
export function optinAbilitySaveAdvantage(name: string, ability: string, when: string, description: string): IDDBEffectHint[] {
  const helper = DDBEnricherData.ChangeHelper;
  return [
    {
      name,
      ac5eOnly: true,
      ac5eChanges: [
        helper.ac5eChange(`optin; ability.${ability}; name=${name}; description=${when}`, 20, "flags.automated-conditions-5e.save.advantage"),
      ],
      options: { transfer: true, durationSeconds: null, expiry: null, description },
    },
    {
      name,
      ac5eNever: true,
      changes: [helper.abilitySaveRollModeChange(ability, helper.ADVANTAGE)],
      options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying save.` },
    },
  ];
}
