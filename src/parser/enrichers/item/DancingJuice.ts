import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRange, specialDuration } from "../data/ActivityShapes";

/**
 * Dancing Juice (Obojima: Tales from the Tall Grass): coats one melee weapon for an hour. When you hit
 * a creature with it you can force a DC 12 Constitution save; on a failure the coating is used up and
 * the target convulses, its Speed 0 until the end of its next turn. Coating is a self-enchantment (see
 * _ActiveConsumable), so the save outlives the last bottle as its rider, and a failed save ends the
 * coating by hand (End Coating).
 */
export default class DancingJuice extends DDBEnricherData {

  static COAT = "Coat Weapon";

  static SAVE = "Dancing Juice";

  static EFFECT_ID = utils.namedIDStub("Dancing Juice", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      name: DancingJuice.COAT,
      activationType: "action",
      duration: { value: "1", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(DancingJuice.SAVE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "special",
        activationCondition: "When you hit a creature with the coated weapon; on a failed save the coating is used up (End Coating)",
        noeffect: false,
        targetType: "creature",
        targetCount: "1",
        data: {
          range: activityRange({ units: "spec", value: "", special: "The creature hit" }),
          save: { ability: ["con"], dc: { calculation: "", formula: "12" } },
          duration: specialDuration("Until the end of the target's next turn"),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...activeConsumableEffects({
        name: "Dancing Juice",
        drinkName: DancingJuice.COAT,
        endName: "End Coating",
        effectId: DancingJuice.EFFECT_ID,
        description: "One melee weapon is coated for 1 hour. When you hit a creature with it, you can force a DC 12 Constitution saving throw; on a failure the coating is used up and the target convulses, its Speed 0 until the end of its next turn.",
        activityRiders: [itemActivityId(DancingJuice.SAVE)],
      }),
      {
        name: "Convulsing",
        activityMatch: DancingJuice.SAVE,
        changes: DDBEnricherData.ChangeHelper.speedCapChanges(0),
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "targetEnd",
          description: "Convulsing in clumsy dance steps: Speed 0 until the end of your next turn.",
        },
      },
    ];
  }

}
