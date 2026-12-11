import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Respiratory Distress (Obojima: Tales from the Tall Grass): thrown at a point within 60 feet, it
 * bursts into a 15-foot-radius cloud; each creature in it when it appears makes a DC 15 Constitution
 * save or spends its Reaction coughing and loses its concentration. Throw places the sphere (the parse
 * targeted a touched creature), and a failed save applies Coughing: no Reactions until the start of
 * the creature's next turn, with Midi-QOL or AC5e; the broken concentration is by hand.
 */
export default class RespiratoryDistress extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationType: "action",
      overrideTarget: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "15", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Respiratory Distress: Coughing",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "targetStart",
          description: "Coughing and snorting: you spend your Reaction, and your concentration is broken if you were concentrating.",
        },
        midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eNoReactionsChange()],
      },
    ];
  }

}
