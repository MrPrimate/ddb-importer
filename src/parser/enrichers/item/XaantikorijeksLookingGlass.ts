import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Xaantikorijek's Looking Glass (Where Evil Lives): lightning and thunder resistance (DDB's). Once per
 * dawn (DDB's item use) the mirror shows an event from the past of a creature or object in its
 * reflection; the parsed utility is named, kept and works only while attuned.
 */
export default class XaantikorijeksLookingGlass extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Ask About the Past",
      activationCondition: "While holding the mirror and seeing a creature or object in its reflection: ask about its past, shown as an event on the Mundane World",
      overrideActivation: true,
      targetType: "creatureOrObject",
      targetCount: "1",
      noTemplate: true,
    };
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
