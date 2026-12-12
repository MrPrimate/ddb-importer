import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch } from "../data/ActivityShapes";

/**
 * DDB builds an attack beside its save, but the spell has no attack roll: a failed Constitution save
 * deals the necrotic damage and halves the target's speed until the start of the caster's next turn.
 */
export default class ShadowBite extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        save: activitySave({ ability: ["con"], calculation: "spellcasting" }),
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadow Bite: Speed Halved",
        activityMatch: "Cast",
        options: {
          expiry: "sourceStart",
          description: "Your speed is halved until the start of the caster's next turn.",
        },
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5", 20)],
      },
    ];
  }

}
