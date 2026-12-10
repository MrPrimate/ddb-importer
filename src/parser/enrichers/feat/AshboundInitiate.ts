import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Frontiers of Eberron feat. Arcane Enmity marks a creature seen casting a spell; the mark grants
 * its marker Advantage through AC5e until the end of the marker's next turn. DDB grants the
 * Ashbound spells and the skill itself.
 */
export default class AshboundInitiate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Arcane Enmity",
      activationType: "special",
      activationCondition: "A creature you can see casts a spell",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "spec", special: "A creature you can see" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Arcane Enmity",
        activityMatch: "Arcane Enmity",
        options: {
          expiry: "sourceEnd",
          description: "The Ashbound Initiate has Advantage on attack rolls against this creature until the end of their next turn.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "effectOriginTokenId === tokenId",
            20,
            "flags.automated-conditions-5e.grants.attack.advantage",
          ),
        ],
      },
    ];
  }

}
