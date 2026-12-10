import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Rituals (The Griffon's Saddlebag: Book Two): a command word lights or snuffs a small illusory
 * flame above it that sheds light like a candle (Illusory Flame). Once per dawn (DDB's use), used as an
 * extra material component of a ritual casting, it shortens the casting time by 5 minutes (Ritual
 * Focus, DDB's utility renamed).
 */
export default class RingOfRituals extends DDBEnricherData {

  static FLAME = "Illusory Flame";

  override get activity(): IDDBActivityData {
    return {
      name: "Ritual Focus",
      activationType: "special",
      activationCondition: "When you cast the ritual version of a spell: use the ring as a material component in addition to the spell's own, reducing the total casting time by 5 minutes",
      overrideActivation: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(RingOfRituals.FLAME, {
        activationType: "special",
        condition: "Speak the command word: a small illusory flame appears above the ring, with no heat and needing no oxygen. Speak it again (delete the effect) to snuff it out",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of Rituals: Illusory Flame",
        activityMatch: RingOfRituals.FLAME,
        tokenChanges: [
          helper.upgradeChange(5, 20, "token.light.bright"),
          helper.upgradeChange(10, 20, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The flame sheds light like a candle: bright light in a 5-foot radius and dim light for an additional 5 feet." },
      },
    ];
  }

}
