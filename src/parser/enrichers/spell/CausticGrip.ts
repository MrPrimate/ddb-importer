import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation } from "../data/ActivityShapes";

const RANGE: I5eActivityRange = { override: true, value: "5", units: "ft" };

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * DDB gave the grip a Strength save and a one-minute Restrained. The cast makes the first melee spell
 * attack against a creature within 5 feet, and Grip Attack is the slot-free action attack on later
 * turns, joining the spell's concentration; a hit Restrains until the end of the caster's next turn. The restrained creature's action
 * Strength check against the spell save DC frees it (Escape Check), and it takes the acid again each
 * time it ends its turn restrained (Turn End Damage). Every roll scales from the slot picked at use.
 */
export default class CausticGrip extends DDBEnricherData {

  static damageParts(): I5eDamagePart[] {
    return [DDBEnricherData.basicDamagePart({ number: 4, denomination: 4, type: "acid", scalingMode: "whole", scalingNumber: 2 })];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        range: RANGE,
        target: TARGET,
        damage: { parts: CausticGrip.damageParts() },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Grip Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("On a later turn, while the spell lasts"),
        target: TARGET,
        build: {
          generateRange: true,
          rangeOverride: RANGE,
          generateAttack: true,
          attackOverride: { ability: "spellcasting", type: { value: "melee", classification: "spell" } },
          generateDamage: true,
          damageParts: CausticGrip.damageParts(),
        },
        overrides: {
          data: {
            sort: 2,
            flags: { ddbimporter: { joinConcentration: true } },
          },
        },
      }),
      slotFreeActivity({
        name: "Escape Check",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("The restrained creature tries to free itself"),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { ability: "str", associated: [], dc: { calculation: "spellcasting", formula: "" } },
        },
        overrides: { data: { sort: 3 } },
      }),
      slotFreeActivity({
        name: "Turn End Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature ends its turn restrained by the grip",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: CausticGrip.damageParts(),
        },
        overrides: { data: { sort: 4 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Caustic Grip: Restrained",
        activitiesMatch: ["Cast", "Grip Attack"],
        statuses: ["Restrained"],
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
          description: "You take the grip's acid damage again each time you end your turn restrained. As an action, make a Strength check against the caster's spell save DC, ending the condition on a success.",
        },
      },
    ];
  }

}
