import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Staff of the Ivory Claw (Explorer's Guide to Wildemount): +1 to spell attack rolls while held
 * (DDB's modifiers), and a critical hit with a spell attack deals an extra 3d6 radiant damage, rolled
 * from its own activity.
 */
export default class StaffOfTheIvoryClaw extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Ivory Claw", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You score a critical hit with a spell attack while holding the staff",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "radiant" })],
        range: { value: null, units: "spec" },
        noeffect: true,
      }),
    ];
  }

}
