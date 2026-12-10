import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Incoming! (Obojima: Tales from the Tall Grass): for 1 minute a +2 bonus to AC against ranged
 * attacks: AC5e's AC modifier for ranged weapon and spell attacks. Without AC5e it is a plain +2 AC,
 * removed by hand before a melee attack: dnd5e enables any effect an activity applies, so a
 * disabled toggle would arrive switched on.
 */
export default class Incoming extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Incoming!";
    const description = "+2 bonus to AC against ranged attacks.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("bonus=2; actionType.rwak || actionType.rsak", 20, "flags.automated-conditions-5e.modifyAC")],
        options: { transfer: false, durationSeconds: 60, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("+2", 20, "system.attributes.ac.bonus")],
        options: { transfer: false, durationSeconds: 60, description: `${description} The bonus also counts against melee attacks: disable this effect before a melee attack against you.` },
      },
    ];
  }

}
