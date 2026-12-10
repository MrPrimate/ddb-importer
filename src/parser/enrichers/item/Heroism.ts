import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Heroism (Obojima: Tales from the Tall Grass): Advantage on the next attack roll you make within
 * the next 24 hours. AC5e removes the effect after that roll; without AC5e it is removed by hand.
 */
export default class Heroism extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = (description: string) => ({ transfer: false, durationSeconds: 86400, description });
    return [
      {
        name: "Heroism",
        ac5eOnly: true,
        // AC5e removes the effect after that one roll
        ac5eChanges: [helper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
        options: options("Advantage on the next attack roll you make."),
      },
      {
        name: "Heroism",
        ac5eNever: true,
        changes: [helper.advantageAttackChange()],
        options: options("Advantage on the next attack roll you make; remove this effect after that roll."),
      },
    ];
  }

}
