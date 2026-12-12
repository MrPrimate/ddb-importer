import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId } from "./_ItemActivities";
import { actionActivation, activitySave, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

// the 2014 text's longer fuse ("usually 1 to 6 rounds") otherwise parses as the explosion's duration
const INSTANT: I5eActivityDuration = instantDuration();

/**
 * Dynamite Stick (2024) and Dynamite (Stick) (2014): the 5-foot sphere burst the parser leaves off the
 * save, and a Throw Bundle for sticks bound together beforehand. A bundle is at least two sticks, and
 * each stick after the first adds 1d6 (to 10d6, eight sticks) and 5 feet of radius (to 20 feet), so the
 * bundle spends two sticks and a scaling step per stick after that, offering no more than the stack holds. Throws spend the item's own
 * quantity, so the stack is spent stick by stick and a bundle takes several.
 */
export default class DynamiteStick extends DDBEnricherData {

  static BUNDLE = "Throw Bundle";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ template: templatePatch({ count: "", type: "sphere", size: "5", units: "ft" }) }),
        duration: { ...INSTANT },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const type = this.is2014 ? "bludgeoning" : "force";
    return [{
      init: { name: DynamiteStick.BUNDLE, type: DDBEnricherData.ACTIVITY_TYPES.SAVE, id: itemActivityId(DynamiteStick.BUNDLE) },
      build: {
        generateActivation: true,
        generateConsumption: false,
        generateSave: true,
        generateDamage: true,
        generateTarget: true,
        generateRange: true,
        saveOverride: activitySave({ ability: ["dex"], dc: "12" }),
        activationOverride: actionActivation(
          this.is2014
            ? "Sticks bundled together: the scaling value plus one"
            : "Sticks bound together beforehand (1 minute): the scaling value plus one",
        ),
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: [type] })],
        targetOverride: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          template: templatePatch({ count: "", contiguous: false, type: "sphere", size: "min(10 + 5 * @scaling.increase, 20)", units: "ft" }),
          override: true,
        }),
        rangeOverride: feetRange("60"),
      },
      overrides: {
        addItemConsume: true,
        itemConsumeValue: "2",
        addScalingMode: "amount",
        addScalingFormula: "1",
        // dnd5e's dialog offers 1 to max and spends max + 1 sticks at the top, so a stack of n offers n - 1
        addConsumptionScalingMax: "min(7, @item.quantity - 1)",
        data: { damage: damagePatch({ onSave: "half" }), duration: { ...INSTANT } },
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
