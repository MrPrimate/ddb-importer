import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Mudslick Tower (Phandelver and Below: The Shattered Obelisk): as an action, place the sphere and
 * speak its command word; it grows into a 20-foot-square, 30-foot-high adamantine tower. Each
 * creature in its area makes a DC 15 Dexterity save, taking 10d10 bludgeoning (half on a success),
 * and is pushed next to the tower either way. An action shrinks the empty tower back; its door opens
 * at your command as a bonus action.
 */
export default class MudslickTower extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Expand the Tower",
      activationType: "action",
      activationCondition: "Place the sphere on the ground and speak its command word; each creature in the area is pushed to an unoccupied space next to the tower, and objects there not worn or carried take the damage and are pushed automatically",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "cube", size: "20", width: "", height: "", units: "ft" },
        },
        duration: permanentDuration(),
        damage: { onSave: "half" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Shrink the Tower", {
        activationType: "action",
        condition: "Touch the tower and speak the command word; it must be empty",
        range: { value: "", units: "touch" },
      }),
      itemFeature("Open the Door", {
        activationType: "bonus",
        condition: "The door on the side facing you when it expanded opens only at your command",
      }),
    ];
  }

}
