import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";

/**
 * Shtriga Nonna's Pot of Plenty (Where Evil Lives): once per dusk (DDB's use) a command phrase fills
 * it with stew for fifteen, wholesome or poisoned; each phrase spends the use. The parsed save (DC 16
 * Constitution, Poisoned for 24 hours) is rolled by each creature that eats the poisoned stew, so it
 * spends nothing.
 */
export default class ShtrigaNonnasPotOfPlenty extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Eat the Poisoned Stew",
      activationType: "special",
      activationCondition: "A creature eats stew made with \"Bubble, bubble, toil and trouble\"",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "creature",
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Boil, Boil, Until You Spoil", {
        activationType: "action",
        condition: "The pot fills with a hearty stew that feeds fifteen Humanoids and spoils if uneaten after 24 hours",
        charges: "1",
      }),
      itemFeature("Bubble, Bubble, Toil and Trouble", {
        activationType: "action",
        condition: "The pot fills with stew for fifteen Humanoids, but the stew is poisoned",
        charges: "1",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "1", [{ period: "dusk", type: "recoverAll", formula: "" }]);
  }

}
