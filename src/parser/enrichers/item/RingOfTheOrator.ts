import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ring of the Orator (Phandelver and Below: The Shattered Obelisk): 6 charges (1d6 at dawn, DDB's),
 * kept spent across a re-import. One charge projects your voice to every creature within 1 mile
 * for 1 minute; creatures you can see understand you even without your language.
 */
export default class RingOfTheOrator extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Project Voice",
      activationCondition: "Heard clearly within 1 mile (blocked by magical silence, 1 foot of stone, 1 inch of common metal, a thin sheet of lead or 3 feet of wood); creatures you can see understand you",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d6" }]);
  }

}
