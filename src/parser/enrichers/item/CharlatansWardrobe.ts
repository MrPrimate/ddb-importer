import _SimpleUtility from "./_SimpleUtility";
import { itemCheck } from "./_ItemActivities";

/**
 * Charlatan's Wardrobe (The Griffon's Saddlebag: Book One): a Magic action and a command word change
 * the clothes' appearance, an illusion (Change Appearance). A creature that studies them sees through it
 * on a DC 13 Intelligence (Investigation) check, the examiner's check rather than the wearer's (See
 * Through the Illusion). DDB's parse targeted a creature.
 */
export default class CharlatansWardrobe extends _SimpleUtility {

  get utilityName(): string {
    return "Change Appearance";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return {
      type: "action",
      condition: "Twirl in place and speak the command word: the clothes' new appearance is an illusion that things pass through, and it can only look like clothes",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("See Through the Illusion", {
        ability: "int",
        skill: "inv",
        dc: "13",
        condition: "A creature takes the Study action to examine the clothes: on a success it knows their changed appearance is an illusion",
      }),
    ];
  }

}
