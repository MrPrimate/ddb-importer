import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Dryadleaf (The Griffon's Saddlebag: Book One): eating a mature leaf (a Magic action, DDB's utility)
 * lets you speak with Beasts, Plants and nonmagical plants for 1 minute. Moving the plant to a pot
 * takes 1 minute and a DC 15 Intelligence (Nature) or Wisdom (Survival) check (Repot), or it dies.
 */
export default class Dryadleaf extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const repot = itemCheck("Repot", {
      ability: "",
      dc: "15",
      activationType: "minute",
      condition: "Move the plant to a new pot: Intelligence (Nature) or Wisdom (Survival). On a failure the plant dies",
      self: true,
    });
    foundry.utils.setProperty(repot, "build.checkOverride.associated", ["nat", "sur"]);
    return [repot];
  }

}
