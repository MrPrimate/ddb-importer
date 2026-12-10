import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Teleportation Tablet (Critical Role: Call of the Netherdeep): studying its sigil sequence for 10
 * minutes and a DC 21 Intelligence (Arcana) check learns the circle's destination. Breaking it (an
 * action, its one use, kept spent rather than deleted) opens a 10-foot teleportation circle to that
 * circle within 30 feet, on the same plane, until the end of your next turn. The parse made the
 * break a 30-foot area lasting permanently.
 */
export default class TeleportationTablet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Break the Tablet",
      activationType: "action",
      activationCondition: "On the same plane as the engraved circle: a 10-foot-diameter teleportation circle to it appears in an unoccupied space within 30 feet; the tablet turns to dust",
      addItemConsume: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        // the 10-foot-diameter circle on the ground, placed within the range ("radius" is an emanation)
        target: {
          override: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "circle", size: "5", width: "", height: "", units: "ft" },
        },
        // a special duration: a round would let region cleanup remove the circle before your next turn ends
        duration: specialDuration("Until the end of your next turn: remove the circle then"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = itemCheck("Study the Sigils", {
      ability: "int",
      skill: "arc",
      dc: "21",
      activationType: "minute",
      condition: "After 10 minutes of study: learn the circle's destination on a success",
      self: true,
    });
    return [{ ...check, build: { ...check.build, activationOverride: { ...check.build?.activationOverride, value: 10 } } }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
