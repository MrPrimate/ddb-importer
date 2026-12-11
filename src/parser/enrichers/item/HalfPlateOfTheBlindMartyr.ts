import IgnoreDamageReduction from "./IgnoreDamageReduction";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Half Plate of the Blind Martyr (The Griffon's Saddlebag: Book Two): +2 AC, 8 charges back at 1d4 +
 * 4 daily and the spells they cast (DDB's). The curse: you are blind, with blindsight 60 feet only
 * while wearing it (DDB's blindsight effect). The blindness outlasts removing the armor, so it is an
 * applied effect on you (Blind Martyr's Curse, used on attunement) rather than one of the armor's
 * own, which dnd5e suppresses once it is unequipped. You take 3 psychic damage ignoring resistance and
 * immunity whenever you hit a creature or cast a spell affecting another creature: DDB's damage
 * activity, which spends no charge, with the shared ignore-damage-reduction rule scoped to it and
 * carried by the curse effect.
 */
export default class HalfPlateOfTheBlindMartyr extends IgnoreDamageReduction {

  static CURSE = "Blind Martyr's Curse";

  override get activity(): IDDBActivityData {
    return {
      name: "Curse Backlash",
      activationType: "special",
      activationCondition: "While cursed, whenever you hit a creature with an attack or cast a spell that affects a creature other than yourself: you take 3 psychic damage, which ignores resistance and immunity",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(HalfPlateOfTheBlindMartyr.CURSE, {
        condition: "When you attune to the armor, its curse extends to you: you are blind until the curse is removed by a wish spell or similar magic, even if you remove the armor",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: HalfPlateOfTheBlindMartyr.CURSE,
        activityMatch: HalfPlateOfTheBlindMartyr.CURSE,
        statuses: ["Blinded"],
        // the shared ignore rule rides on the curse, as the backlash outlasts removing the armor
        changes: super.effects.flatMap((effect) => effect.changes ?? []),
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Cursed by the Half Plate of the Blind Martyr: you are blind, even after removing the armor, until a wish spell or similar magic ends the curse. While wearing the armor you have blindsight out to 60 feet.",
        },
      },
    ];
  }

}
