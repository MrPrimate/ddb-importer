import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Aerial Defense: "As long as the mercenary is falling, gliding, or jumping, attacks made against it
 * have disadvantage". Nothing on the actor says it is airborne, so the grant ships as a transfer
 * toggle the GM enables while it is.
 */
export default class AerialDefense extends _MonsterFeatureSupport {

  get grantsDisadvantage(): boolean {
    return (/\battacks? (?:made )?against (?:it|him|her|them|the [\w' -]+?) ha(?:ve|s) disadvantage\b|\battack [\w' -]+? while\b[^.]*\bhave disadvantage\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.grantsDisadvantage) return [];
    return [
      {
        name: this.key,
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          description: "Attack rolls against this creature have Disadvantage. Enable this effect while the creature is falling, gliding, or jumping.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
    ];
  }

}
