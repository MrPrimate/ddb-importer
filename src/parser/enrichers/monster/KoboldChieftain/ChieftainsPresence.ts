import DDBEnricherData from "../../data/DDBEnricherData";
import { activityTemplate, selfRange, targetPatch } from "../../data/ActivityShapes";

/**
 * Chieftain's Presence: dragons and kobolds within 30 feet of the chieftain can't be charmed or
 * frightened. An emanation from the chieftain's token gives allies inside it both condition
 * immunities; leaving out allies that are neither dragons nor kobolds is by hand.
 */
export default class ChieftainsPresence extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Aura",
      activationType: "special",
      targetType: "ally",
      data: {
        range: selfRange(),
        target: targetPatch({
          override: true,
          type: "ally",
          template: activityTemplate({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
        }),
        behaviors: [DDBEnricherData.BehaviorHelper.applyEffect({ effects: this.data.name })],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: this.data.name,
        standalone: true,
        options: {
          description: "Dragons and kobolds within 30 feet of the kobold chieftain can't be Charmed or Frightened.",
        },
        changes: [C.conditionImmunityChange("charmed"), C.conditionImmunityChange("frightened")],
      },
    ];
  }

}
