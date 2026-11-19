import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Heroic Rush, the "Victorious Inspiration" DDB action: its trigger. */
export default class VictoriousInspiration extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You reduce a creature to 0 Hit Points with an attack: an ally within 30 feet gains Heroic Inspiration until the end of its next turn",
    };
  }

}
