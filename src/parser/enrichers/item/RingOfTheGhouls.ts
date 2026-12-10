import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Ring of the Ghouls (Book of Ebon Tides): 3 charges regaining 1d3 at dawn. When you hit with a melee
 * attack, your reaction and a charge force a DC 13 Constitution save, paralyzed until the end of the
 * target's next turn on a failure (DDB's parsed save and effect).
 */
export default class RingOfTheGhouls extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Ghoul's Touch",
      activationType: "reaction",
      activationCondition: "When you hit a creature with a melee attack",
      overrideActivation: true,
      // a character import has no parsed pool, so the parse adds no use to spend
      addItemConsume: true,
      targetType: "creature",
      targetCount: 1,
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: specialRange("The creature you hit"),
      },
    };
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
