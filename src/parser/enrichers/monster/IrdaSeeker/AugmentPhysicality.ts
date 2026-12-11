import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { parseBenefitRiders } from "../Generic/_ResistanceText";

/**
 * For 1 minute the irda is Large and makes Strength and Dexterity saves with Advantage. The Irda
 * Veil Keeper's version also gives attack rolls against it Disadvantage, read as an AC5e and midi
 * grant. Shrinking to fit a smaller space, and the veil keeper's version ending when it is
 * Incapacitated, are by hand.
 */
export default class AugmentPhysicality extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bis Large\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const saves = (/\bStrength and Dexterity saving throws with advantage\b/i).test(this.text)
      ? [C.advantageAbilitySaveChange("str"), C.advantageAbilitySaveChange("dex")]
      : [];
    const riders = parseBenefitRiders(this.text);
    return [
      {
        name: "Augment Physicality",
        options: {
          durationSeconds: this.seconds(this.text),
          description: `Large, with Advantage on Strength and Dexterity saving throws.${riders.ac5eChanges.length > 0 ? " Attack rolls against it have Disadvantage." : ""}`,
        },
        changes: [C.overrideChange("lg", 20, "system.traits.size"), ...saves],
        ac5eChanges: riders.ac5eChanges,
        midiChanges: riders.midiChanges,
      },
    ];
  }

}
