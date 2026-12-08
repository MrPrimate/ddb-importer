import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemUses } from "./_ItemActivities";

/**
 * Ruby Red Bike (Obojima: Tales from the Tall Grass): a bicycle with a walking speed of 70 feet. After
 * moving at least 60 feet on it on your turn you can use an action to raise a fiery wall along the path
 * you took, as Wall of Fire, once per dawn. The Wall of Fire cast spends the bike's dawn use (the parse
 * had a bare action utility), with a Cast Wall of Fire utility in its place when the spell is missing
 * from the compendium; riding at 70 feet is by hand. DDB attaches Wall of Fire as an item spell, and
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
          data: { activation: { type: "action", value: 1, condition: RubyRedBike.CONDITION, override: true } },
        },
      },
      ...castFallbacks([{ spell: RubyRedBike.SPELL, charges: 1, condition: RubyRedBike.CONDITION }]),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [RubyRedBike.SPELL]);
  }

}
