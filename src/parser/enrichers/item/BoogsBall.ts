import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityTemplate, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Boog's Ball (Flee, Mortals!): thrown as an action at a point within 60 feet, it grows to a
 * 10-foot radius, or a 5-foot radius when thrown 30 feet or less; DC 15 Dexterity or 4d6
 * bludgeoning (DDB's), nothing on a success. It returns to you afterwards, so it spends nothing.
 */
export default class BoogsBall extends DDBEnricherData {

  static SAVE = { ability: ["dex"], dc: "15" };

  override get activity(): IDDBActivityData {
    return {
      name: "Throw (Beyond 30 Feet)",
      primaryOnly: true,
      activationType: "action",
      activationCondition: "At a point you can see more than 30 feet away; the ball then returns to your hand or a pack you wear",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "sphere", size: "10", units: "ft" }),
          override: true,
        }),
        damage: damagePatch({ onSave: "none" }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Throw (30 Feet or Less)", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "At a point you can see within 30 feet; the ball then returns to your hand or a pack you wear",
        range: feetRange("30"),
        template: activityTemplate({ type: "sphere", size: "5" }),
        save: BoogsBall.SAVE,
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["bludgeoning"] })],
        onSave: "none",
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

}
