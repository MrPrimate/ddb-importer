import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Amity (Bigby Presents: Glory of the Giants): the bond with a willing creature (healing
 * you receive also reaches it) is narrative. Invoking the rune, a reaction once per dawn: when the
 * bonded creature within 60 feet hits with an attack roll, the hit becomes a critical hit.
 * The once-per-dawn invocation spends the item's use, kept spent across a re-import.
 */
export default class RingOfAmity extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Invoke the Rune",
      activationType: "reaction",
      activationCondition: "The bonded creature hits a target with an attack roll while within 60 feet of you: the hit becomes a critical hit",
      noConsumeTargets: true,
      addItemConsume: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
