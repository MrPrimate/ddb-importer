import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Goblin Jumper Cables (World of Warcraft): once per dawn (DDB's use), a Magic action and a DC 15
 * Intelligence (Arcana) check using Tinker's Tools revives a creature dead no longer than 1 minute
 * (not of old age) with 1 Hit Point; on a failure you take 2d6 lightning. DDB's parse rolled the
 * lightning as the only activity, spending the use.
 */
export default class GoblinJumperCables extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const revive = itemCheck("Revive", {
      ability: "int",
      skill: "arc",
      dc: "15",
      activationType: "action",
      condition: "Attach the cables to a creature dead no longer than 1 minute that didn't die of old age, using Tinker's Tools: on a success it revives with 1 Hit Point",
      charges: "1",
      // you make the check, not the dead creature
      self: true,
    });
    return [
      revive,
      itemProperty("Failed Revival", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "On a failed check, you take this damage",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["lightning"] })],
        selfTarget: true,
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

}
