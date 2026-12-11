import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll, targetPatch } from "../../data/ActivityShapes";

export default class PsychicWhispers extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return null;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Psychic Whispers",
      addItemConsume: true,
      addSingleFreeUse: true,
      data: {
        target: targetPatch({
          type: "ally",
          count: "@prof",
          choice: true,
          special: "",
        }),
        roll: activityRoll({ formula: `@scale.${this.subclassIdentifier("Soulknife")}.die.die`, name: "Hours active roll", visible: false }),
      },
    };
  }

}
