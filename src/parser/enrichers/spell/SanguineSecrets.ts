import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The caster learns the target's details from the description. Their next attack roll against it
 * before the end of their next turn has Advantage (AC5e, used once); the next ability check is left
 * to the roll dialog, since a check does not target the creature.
 */
export default class SanguineSecrets extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sanguine Secrets: Exposed",
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
          description: "The caster's next ability check or attack roll against you before the end of their next turn has Advantage.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; effectOriginTokenId === tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      },
    ];
  }

}
