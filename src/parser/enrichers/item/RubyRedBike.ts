import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Ruby Red Bike (Obojima: Tales from the Tall Grass): a bicycle with a walking speed of 70 feet. After
 * moving at least 60 feet on it on your turn you can use an action to raise a fiery wall along the path
 * you took, as Wall of Fire, once per dawn. The Wall of Fire cast spends the bike's dawn use (the parse
 * had a bare action utility); riding at 70 feet is by hand. DDB attaches Wall of Fire as an item spell, and
 * the per-spell parse then clears the item's pool, so the dawn use is set here.
 */
export default class RubyRedBike extends DDBEnricherData {

  static SPELL = "Wall of Fire";

  static CONDITION = "After moving at least 60 feet on the bicycle this turn: the wall follows the path you took";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const cast = itemCast(RubyRedBike.SPELL, { charges: 1 });
    return [
      {
        ...cast,
        overrides: {
          ...cast.overrides,
          data: { activation: actionActivation(RubyRedBike.CONDITION) },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }
}
