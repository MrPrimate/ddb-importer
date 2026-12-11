import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Canister of Vreyval's Soothing Tea (The Griffon's Saddlebag: Book Two): 2d4 + 2 bags of tea when
 * found, the item's uses at the most a canister holds (10; lower it to the rolled number by hand).
 * Drinking a hot cup (an action) restores 1d6 + 2 hit points and as many temporary hit points (apply
 * the same roll again as temporary hit points), and suppresses being Charmed or Frightened for 1
 * hour. A cup left to cool restores half and suppresses nothing.
 */
export default class CanisterOfVreyvalsSoothingTea extends DDBEnricherData {

  static HOT = "Drink Hot Tea";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CanisterOfVreyvalsSoothingTea.HOT,
      activationType: "action",
      activationCondition: "Steep a bag for 1 minute in a cup of boiling water, then drink it. You also gain the healing rolled as temporary hit points: apply the roll a second time as temporary hit points",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "2", types: ["healing"] }),
        duration: activityDuration({ units: "hour", value: "1" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: { count: "", contiguous: false, type: "", size: "", units: "ft" },
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Drink Cooled Tea", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "floor((1d6 + 2) / 2)", types: ["healing"] }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "Tea left to cool restores only half, gives half as many temporary hit points (apply the roll again as temporary hit points) and suppresses nothing" },
        targetOverride: targetPatch({
          type: "self",
          count: "",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
        rangeOverride: selfRange(),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Soothed",
        activityMatch: CanisterOfVreyvalsSoothingTea.HOT,
        changes: [helper.conditionImmunityChange("charmed"), helper.conditionImmunityChange("frightened")],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Any effect causing you to be Charmed or Frightened is suppressed for 1 hour, after which it resumes if its duration hasn't expired. The conditions are suppressed here; suspend any other changes those effects make (a speed of 0, for example) by hand.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
