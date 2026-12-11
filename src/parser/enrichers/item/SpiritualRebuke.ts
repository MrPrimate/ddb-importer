import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacerData } from "../data/RegionBuilders";
import { activityDuration, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Spiritual Rebuke (Obojima: Tales from the Tall Grass): poured, it stains the earth into a 10-foot
 * cube void of magic, as Antimagic Field, for 1 year. On dnd5e 6.1 Pour places the cube with the
 * system's antimagic behavior, as Antimagic Field does, spending the potion; earlier versions place the
 * plain cube and the antimagic is by hand (the parse targeted a touched creature).
 */
export default class SpiritualRebuke extends DDBEnricherData {

  static CONDITION = "The cube is void of magic, as if under the effects of Antimagic Field (set the area's top to 10 feet above the ground); remove it after a year";

  get antimagicBehavior(): I5eActivityBehavior | null {
    return DDBEnricherData.BehaviorHelper.antimagic({ name: "Spiritual Rebuke" });
  }

  override get type(): IDDBActivityType | null {
    return this.antimagicBehavior ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData {
    const behavior = this.antimagicBehavior;
    if (behavior) {
      return regionPlacerData("Pour", {
        template: { type: "cube", size: "10" },
        affects: "creature",
        rangeSpecial: "The ground where you pour the potion",
        activationType: "action",
        activationCondition: SpiritualRebuke.CONDITION,
        duration: durationPatch({ units: "year", value: "1", special: "" }),
        consume: true,
        consumeValue: "1",
        behaviors: [behavior],
      });
    }
    return {
      name: "Pour",
      activationType: "action",
      overrideActivation: true,
      activationCondition: SpiritualRebuke.CONDITION,
      overrideTarget: true,
      data: {
        target: targetPatch({
          type: "space",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "cube", size: "10", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "year", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
