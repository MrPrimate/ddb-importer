import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Tentacle Whip (Monsters of Drakkenheim): +2 (DDB's) with a 20-foot reach, and once per turn a hit
 * on a Large or smaller creature can pull it 10 feet towards you.
 */
export default class TentacleWhip extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Pull", {
        condition: "Once per turn, when you hit a Large or smaller creature with the whip: pull it 10 feet towards you",
        targetCreature: true,
        rangeSpecial: "The creature you hit",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.range.reach", 20);
      },
    };
  }

}
