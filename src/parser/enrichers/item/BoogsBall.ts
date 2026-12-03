import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Boog's Ball (Flee, Mortals!): thrown as an action at a point within 60 feet, it grows to a
 * 10-foot radius, or a 5-foot radius when thrown 30 feet or less; DC 15 Dexterity or 4d6
 * bludgeoning (DDB's), nothing on a success. It returns to you afterwards, so it spends nothing.
 */
export default class BoogsBall extends DDBEnricherData {

  static SAVE = { ability: ["dex"], formula: "15" };

  override get activity(): IDDBActivityData {
    return {
      name: "Throw (Beyond 30 Feet)",
      primaryOnly: true,
      activationType: "action",
      activationCondition: "At a point you can see more than 30 feet away; the ball then returns to your hand or a pack you wear",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { type: "sphere", size: "10", units: "ft", count: "", contiguous: false },
        },
        damage: { onSave: "none" },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Throw (30 Feet or Less)", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "At a point you can see within 30 feet; the ball then returns to your hand or a pack you wear",
        range: { value: "30", units: "ft" },
        template: { type: "sphere", size: "5" },
        save: BoogsBall.SAVE,
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["bludgeoning"] })],
        onSave: "none",
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

}
