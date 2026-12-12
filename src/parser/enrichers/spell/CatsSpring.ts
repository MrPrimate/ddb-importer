import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB sent the claw's two damage types as two parts, so it rolled both. They are one part whose type
 * is picked when the damage is rolled. A hit marks the target: the caster's next attack roll against
 * it before the end of the caster's next turn has Advantage (AC5e `once`, scoped to the caster).
 */
export default class CatsSpring extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creatureOrObject",
          count: "1",
          choice: false,
          special: "",
          override: true,
        }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["slashing", "force"], scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cat's Spring: Pounced",
        activityMatch: "Cast",
        options: {
          expiry: "sourceEnd",
          description: "The next attack roll the caster makes against you before the end of the caster's next turn has Advantage.",
        },
        ac5eChanges: [
          // a grants flag is read on rolls against the holder: the roller (the caster) is `tokenId`
          DDBEnricherData.ChangeHelper.ac5eChange("once; effectOriginTokenId === tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      },
    ];
  }

}
