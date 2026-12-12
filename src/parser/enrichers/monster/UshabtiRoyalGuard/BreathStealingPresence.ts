import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Breath-Stealing Presence: "each creature of the ushabti's choice within 30 feet of the ushabti",
 * an area around the ushabti whose targets it picks. Being unable to speak or breathe is by hand.
 */
export default class BreathStealingPresence extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { rangeSelf: true, targetChoice: true };
  }

}
