import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Distortion: ranged attacks against the malakbel have Disadvantage, granted through midi-qol and
 * AC5e for ranged weapon and spell attacks.
 */
export default class Distortion extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Distortion",
        options: { transfer: true, description: "Ranged attacks against this creature have Disadvantage." },
        midiChanges: [
          C.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.rwak"),
          C.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.rsak"),
        ],
        ac5eChanges: [C.ac5eChange("actionType.rwak || actionType.rsak", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
      },
    ];
  }

}
