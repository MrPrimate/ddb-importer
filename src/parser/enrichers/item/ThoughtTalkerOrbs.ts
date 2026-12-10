import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Thought Talker Orbs (Grim Hollow Campaign Guide): touching the orbs together (a Magic action)
 * activates them for 7 days, the Emitter Orb capturing thoughts in a 5-foot sphere centered on it (no
 * area to place, as the orb moves with whoever carries it).
 * Each creature entering the sphere for the first time on a turn, or starting its turn there, makes
 * the DC 13 Wisdom save as a separate card with no area to place: on a failure the Receiver Orb's
 * holder learns its surface thoughts for 1 minute, on a success it is immune for 24 hours.
 */
export default class ThoughtTalkerOrbs extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate the Orbs",
      activationType: "action",
      activationCondition: "Touch the two orbs together: the Emitter Orb captures thoughts within a 5-foot sphere centered on it",
      overrideActivation: true,
      // the sphere moves with whoever carries the Emitter Orb, so a placed area would mark the wrong spot
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "day", value: "7" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Thought Capture", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "13" },
        condition: "While the orbs are active, a creature enters the Emitter Orb's sphere for the first time on a turn or starts its turn there: on a failure the Receiver Orb's holder is aware of its surface thoughts for 1 minute, even if it leaves; on a success it is immune for 24 hours",
        range: { value: null, units: "spec", special: "The Emitter Orb's 5-foot sphere" },
        data: { duration: instantDuration() },
      }),
    ];
  }

}
