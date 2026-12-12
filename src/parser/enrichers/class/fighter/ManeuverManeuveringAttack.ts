import DDBEnricherData from "../../data/DDBEnricherData";
import Maneuver from "./Maneuver";
import { damagePatch } from "../../data/ActivityShapes";

export default class ManeuverManeuveringAttack extends Maneuver {
  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: this.diceString,
              types: DDBEnricherData.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

}
