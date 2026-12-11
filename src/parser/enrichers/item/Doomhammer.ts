import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Doomhammer (World of Warcraft): +3 and an extra 1d8 lightning on a hit, and Storm's Passage, Wind
 * Walk once per dawn (DDB's). Lightning Rod is a Reaction reducing Lightning damage to a creature you
 * can see within 60 feet to 0. Doom Winds (doubled Speed and an extra one-attack Attack action while
 * raging) and Lava Stride are described.
 */
export default class Doomhammer extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Lightning Rod", {
        activationType: "reaction",
        condition: "While holding Doomhammer, when a creature you can see within 60 feet of you would take Lightning damage: reduce the damage to 0",
        range: feetRange("60"),
        targetCreature: true,
      }),
    ];
  }

}
