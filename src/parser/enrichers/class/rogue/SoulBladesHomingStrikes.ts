import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class SoulBladesHomingStrikes extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Homing Strikes",
      // no action: added to an attack roll that missed
      activationType: "special",
      activationCondition: "You miss with a Psychic Blade attack",
      data: {
        img: "systems/dnd5e/icons/svg/damage/force.svg",
        roll: activityRoll({ formula: `@scale.${this.subclassIdentifier("Soulknife")}.die.die`, name: "Roll Attack Bonus", visible: false }),
      },
    };
  }

}
