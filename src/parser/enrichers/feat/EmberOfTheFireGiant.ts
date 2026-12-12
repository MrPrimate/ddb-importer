import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Bigby Presents: Glory of the Giants Ember of the Fire Giant. Fire resistance is DDB's modifier.
 * Searing Ignition is DDB's action, routed here by name: it replaces one attack of the Attack action
 * (once per turn), so its activation is special, and its fire damage is 1d8 + your Proficiency
 * Bonus, which DDB's action leaves out. The save, the 15 foot area and the parsed Blinded effect are
 * DDB's.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class EmberOfTheFireGiant extends Generic {

  static SEARING_IGNITION = "Ember of the Fire Giant: Searing Ignition";

  override get activity(): IDDBActivityData | null {
    if (this.name !== EmberOfTheFireGiant.SEARING_IGNITION) return null;
    return {
      name: EmberOfTheFireGiant.SEARING_IGNITION,
      activationType: "special",
      activationCondition: "You take the Attack action and replace one attack (once per turn)",
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@prof", types: ["fire"] })],
        }),
      },
    };
  }

}
