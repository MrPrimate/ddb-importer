import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieCastActivities, hitDieDamageActivities } from "./_HitDiceSpell";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, activitySave, reactionActivation } from "../data/ActivityShapes";

const ATTACKER: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "The attacker" }, template: {} };

/**
 * Grim Hollow blood magic: seven Hit Point Dice are spent with the slot to wrap the caster in blood
 * for 10 minutes, one cast per die size. A melee hit from within 5 feet rolls those dice plus the
 * spellcasting modifier as Necrotic damage to the attacker (Retaliation). A melee weapon hit lets the
 * caster's Reaction stick the weapon on a failed Strength save (Entrap Weapon, Grappled while the
 * weapon is held), and the attacker's action Athletics check frees it (Free Weapon). The number of
 * weapons trapped is counted by hand.
 */
export default class ViscousSheath extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 7, target: SELF_TARGET }),
      ...hitDieDamageActivities({
        name: "Retaliation",
        count: 7,
        type: "necrotic",
        bonus: "@mod",
        spend: false,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature within 5 feet hits you with a melee attack roll",
        }),
        target: ATTACKER,
      }),
      slotFreeActivity({
        name: "Entrap Weapon",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: reactionActivation("A creature hits you with a Melee weapon"),
        target: ATTACKER,
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 20 } },
      }),
      slotFreeActivity({
        name: "Free Weapon",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("The creature tries to free its stuck weapon"),
        target: ATTACKER,
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { ability: "str", associated: ["ath"], dc: { calculation: "spellcasting", formula: "" } },
        },
        overrides: { data: { sort: 21 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Viscous Sheath",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          durationSeconds: 600,
          description: "A creature within 5 feet that hits you with a melee attack roll takes the spell's Necrotic damage. When a Melee weapon hits you, your Reaction can stick it to you.",
        },
      },
      {
        name: "Entrapped Weapon: Grappled",
        statuses: ["Grappled"],
        activityMatch: "Entrap Weapon",
        options: {
          // capped at the spell's 10 minutes; the weapons are released when it ends
          durationSeconds: 600,
          description: "Your weapon is stuck to the caster and can't be used. You are Grappled until you release it or free it with an action Strength (Athletics) check against the caster's spell save DC. When Viscous Sheath ends, the weapon is released: remove this effect.",
        },
      },
    ];
  }

}
