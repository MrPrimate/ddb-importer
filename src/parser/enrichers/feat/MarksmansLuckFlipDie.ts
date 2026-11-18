import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Gunslinger Marksman's Luck, the "Marksman's Luck: Flip Die" DDB action: once per turn, one
 * damage die of a Ranged weapon roll (not a d4) is turned over. Changing a single rolled die has no
 * dnd5e or module form, so the activity is the reminder with its trigger stated.
 */
export default class MarksmansLuckFlipDie extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Once per turn, when you roll damage with a Ranged weapon: turn one damage die (not a d4) to its opposite face",
    };
  }

}
