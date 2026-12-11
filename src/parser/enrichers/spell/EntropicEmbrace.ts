import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The cast is a self utility for the minute (DDB made the extra damage the cast and the extra
 * healing a second activity). Preternatural Calm is AC5e's concentration success (natively a
 * reminder); the Shadow Shroud is text. Once on each of the caster's turns, Touch of the Void adds
 * 1d4 Necrotic to damage or 1d4 to healing (1d4 more per slot level above 1st), two slot-free rolls.
 */
export default class EntropicEmbrace extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: { sort: 1, target: SELF_TARGET, range: SELF_RANGE },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const condition = "Once on each of your turns, when you damage or heal a creature";
    return [
      slotFreeActivity({
        name: "Touch of the Void Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({ type: "special", value: 1, condition }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "necrotic", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { allowCritical: true, data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Touch of the Void Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({ type: "special", value: 1, condition }),
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "healing", scalingMode: "whole", scalingNumber: 1 }),
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Entropic Embrace",
        activityMatch: "Cast",
        options: {
          expiry: null,
          description: "You are swathed in the essence of the Void. Preternatural Calm: you automatically succeed on Constitution saving throws to maintain Concentration. Shadow Shroud: your space is Lightly Obscured. Touch of the Void: once on each of your turns, deal an extra 1d4 Necrotic damage to a creature you damage, or restore an extra 1d4 Hit Points to a creature you heal.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.concentration.success"),
        ],
      },
    ];
  }

}
