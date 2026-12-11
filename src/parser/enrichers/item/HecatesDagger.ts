import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemUses,
  optinCheckAdvantage,
  setItemCastCharges,
  setItemCastDetails,
  setItemCastUses,
} from "./_ItemActivities";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Hecate's Dagger (Book of Ebon Tides): a +3 dagger (DDB's bonus). Once per day it casts geas on a
 * cleric, paladin or devout follower of Hecate (its own use), and once per day either ebon tide or
 * dimension door (the item's one daily use, shared); the casts are DDB's item spells or the ones read
 * from the description. Speaking Hecate's name gives Advantage on your counterspell rolls: an AC5e
 * opt-in on the spellcasting ability checks.
 */
export default class HecatesDagger extends DDBEnricherData {

  static GEAS = "Geas";

  static SHADOWS = [
    { spell: "Ebon Tide", charges: 1 },
    { spell: "Dimension Door", charges: 1 },
  ];

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Hecate's Dagger: Hecate's Name",
      ["int", "wis", "cha"],
      "Counterspell ability check after speaking Hecate's name",
      "Speaking Hecate's name while wielding the dagger, your counterspell rolls have Advantage.",
    );
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, HecatesDagger.SHADOWS);
    // a cast brings its own consumption: put geas on its own daily use
    setItemCastUses(this.data, { limited: [HecatesDagger.GEAS], period: "day" });
    setItemCastDetails(this.data, {
      [HecatesDagger.GEAS]: {
        activation: activityActivation({
          type: "minute",
          value: 1,
          condition: "Only on a cleric, paladin, or devout follower of Hecate",
        }),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return {
      // Control Shadows' shared daily use; DDB sends the item no limited use
      ...itemUses(this, "1", [{ period: "day", type: "recoverAll", formula: "" }]),
      retainActivityUseSpent: true,
    };
  }
}
