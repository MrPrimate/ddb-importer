import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Displacement Field (Obojima: Tales from the Tall Grass): until the start of your next turn, attack
 * rolls against you have Disadvantage: an AC5e and Midi-QOL grant, described for a table without
 * either.
 */
export default class DisplacementField extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until the start of your next turn"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Displacement Field",
        midiChanges: [helper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")],
        ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
        options: {
          transfer: false,
          // the drinker's own turn: a last dose deletes the bottle the source expiry would look up
          durationSeconds: null,
          expiry: "targetStart",
          description: "You appear to stand next to your actual location: attack rolls against you have Disadvantage until the start of your next turn.",
        },
      },
    ];
  }

}
