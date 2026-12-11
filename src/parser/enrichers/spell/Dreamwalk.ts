import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** Up to ten willing creatures can dream lucidly for the duration; the marker carries the reminder. */
export default class Dreamwalk extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "willing",
          count: "10",
          choice: true,
          special: "Up to ten willing creatures you can see",
          override: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dreamwalk: Lucid Dreaming",
        options: {
          description: "You dream lucidly whenever you sleep and always know if the dream spell is targeting you. When the spell is cast you can choose to fall asleep instantly, even if a trait such as Fey Ancestry would normally prevent it.",
        },
      },
    ];
  }

}
