import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Torrdok's Magnificent Forgery (The Griffon's Saddlebag: Book Two): an action and the first command
 * word fasten the mirror to a wall or unfasten it (Fasten or Unfasten). After 24 hours facing a room
 * no larger than 40 feet on a side, it becomes a painting of the room; a creature's action and the
 * second command word move it into a demiplane copy of the room, or back (Enter the Painting, DDB's
 * utility). A DC 15 Intelligence (Arcana or Investigation) check reveals the painting's true nature
 * (Examine the Painting).
 */
export default class TorrdoksMagnificentForgery extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Enter the Painting",
      activationType: "action",
      activationCondition: "The fastened mirror has become a painting after facing a room no larger than 40 feet on a side for 24 hours: touch it and speak the second command word to enter the demiplane copy of the room, or again from inside to return to the nearest unoccupied space to the mirror",
      targetType: "self",
      rangeSelf: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const examine = itemCheck("Examine the Painting", {
      ability: "int",
      dc: "15",
      condition: "A creature studies the painting: on a success it learns the painting's true nature, but not the command words",
    });
    if (examine.build) examine.build.checkOverride = { ...examine.build.checkOverride, associated: ["arc", "inv"] };
    foundry.utils.setProperty(examine, "overrides.data.range", { value: null, units: "spec", special: "The painting", override: true });
    return [
      itemFeature("Fasten or Unfasten", {
        activationType: "action",
        condition: "Speak the first command word while the mirror is against a wall or similar vertical surface to fasten it, or again to unfasten it. Anything brought into the demiplane is shunted back to the room when the mirror is removed",
      }),
      examine,
    ];
  }

}
