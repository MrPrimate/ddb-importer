import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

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
        target: {
          affects: {
            count: "@prof",
            type: "ally",
            choice: true,
            special: "",
          },
        },
        roll: activityRoll({ formula: `@scale.${this.subclassIdentifier("Soulknife")}.die.die`, name: "Hours active roll", visible: false }),
      },
    };
  }

}
