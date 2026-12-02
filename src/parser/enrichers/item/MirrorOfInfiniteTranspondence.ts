import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Mirror of Infinite Transpondence (Tal'Dorei Campaign Setting Reborn): as an action, a mirror opens a
 * visual link with its pair for 10 minutes, across planes. The link can be activated three times from
 * either end before the next dawn: 3 uses (DDB had 1), kept spent across a re-import.
 */
export default class MirrorOfInfiniteTranspondence extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Open the Link",
      activationCondition: "The two mirrors act as opposite sides of the same open window, even across planes; three activations from either end per dawn",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
