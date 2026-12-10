import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Glacierpress Boots (Northlands Worldbook), 3 charges (1d3 at dawn). Activate (1 charge, 1 hour):
 * move in a straight line through the space of any creature smaller than Huge without provoking
 * Opportunity Attacks. The first time you enter a creature's space during such a move it makes a
 * DC 15 Strength save or is pushed ahead of you for the rest of the move (Push Through).
 */
export default class GlacierpressBoots extends DDBEnricherData {

  static ACTIVATE = "Activate";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: GlacierpressBoots.ACTIVATE,
      activationType: "action",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "hour", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Push Through", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "15" },
        condition: "While the boots are active, the first time you enter a creature's space during a straight-line move: on a failure it is pushed ahead of you for the rest of your move",
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Glacierpress Boots",
      activityMatch: GlacierpressBoots.ACTIVATE,
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "You can move in a straight line through the space of any creature smaller than Huge without provoking Opportunity Attacks for this movement. The first time you enter a creature's space during such a move, it makes a DC 15 Strength saving throw or is pushed ahead of you for the rest of your move (Push Through).",
      },
    }];
  }

}
