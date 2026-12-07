import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Censer of Arguing Spirits (Obojima: Tales from the Tall Grass): with the lid off, the smoke faces of
 * three elderly men each answer one question, then none can be asked another until 7 days have
 * passed. Three uses, one per question, recovered by hand as no rest period matches a week (the parse
 * read the 7 days as the activity's duration).
 */
export default class CenserOfArguingSpirits extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Ask a Question",
      activationType: "special",
      activationCondition: "With the lid off: ask one of the three men a question, which he answers to the best of his ability. Each man can't be asked again until 7 days have passed (recover his use by hand)",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
