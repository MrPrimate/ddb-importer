import IgnoreDamageReduction from "./IgnoreDamageReduction";
import { damagePatch, specialDuration } from "../data/ActivityShapes";

/**
 * Greaves of Dendallen (The Griffon's Saddlebag: Book One): a Climb Speed equal to your Speed (DDB's
 * effect), walking on liquids and a 30-foot jump for 10 feet of movement once per turn (text). Curse:
 * putting them on forces a DC 20 Constitution save; on a failure you are cursed and take 6d8 Necrotic
 * damage that ignores Resistance and Immunity (Curse, with the shared damage rule), and your legs stay
 * broken (Broken Legs): removed, they leave your Speed 0, rising 5 feet a day.
 */
export default class GreavesOfDendallen extends IgnoreDamageReduction {

  static CURSE = "Curse";

  override get activity(): IDDBActivityData {
    return {
      name: GreavesOfDendallen.CURSE,
      activationType: "special",
      activationCondition: "You put on the greaves for the first time. On a success you know the curse and can remove them at once",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        damage: damagePatch({ onSave: "none" }),
        duration: specialDuration("Until a Remove Curse spell or similar magic"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        name: "Greaves of Dendallen: Broken Legs",
        activityMatch: GreavesOfDendallen.CURSE,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Cursed: the greaves can't be removed without a Remove Curse spell or similar magic, and your legs are broken but don't hinder you while you wear them. Once removed, your Speed becomes 0 and rises by 5 feet for every 24 hours until it returns to normal.",
        },
      },
    ];
  }

}
