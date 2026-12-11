import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { INSTANT_DURATION, METAMAGIC_CONDITION } from "./_PlanarShard";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Feywild Shard (Tasha's Cauldron of Everything): when you use a Metamagic option you can roll on
 * the Wild Magic Surge table; a spell result is too wild for the Metamagic and needs no
 * concentration. Once per dawn unless you are a Wild Magic sorcerer: the main activity spends the
 * use (as the official copy), a second one is the sorcerer's free roll.
 */
export default class FeywildShard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Wild Magic Surge",
      activationType: "special",
      activationCondition: `${METAMAGIC_CONDITION}: roll on the Wild Magic Surge table (a Wild Magic sorcerer uses the free activity)`,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: INSTANT_DURATION,
        roll: activityRoll({ formula: "1d100", name: "Wild Magic Surge" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Wild Magic Surge (Wild Magic Sorcerer)", {
        condition: `${METAMAGIC_CONDITION}: a Wild Magic sorcerer rolls on the table with no daily limit`,
        roll: activityRoll({ formula: "1d100", name: "Wild Magic Surge" }),
      }),
    ];
  }

}
