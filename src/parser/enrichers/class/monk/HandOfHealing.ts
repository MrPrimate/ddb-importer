import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class HandOfHealing extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hand of Healing",
      // "As a Magic action" (an action in 2014); the Flurry of Blows replacement is used from Flurry
      activationType: "action",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "touch" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@scale.${this.classIdentifier("Monk")}.die.die + @abilities.wis.mod`,
          type: "healing",
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            skipScale: true,
          },
        },
      },
    };
  }

}
