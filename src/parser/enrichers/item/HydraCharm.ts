import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Hydra Charm (The Griffon's Saddlebag: Book Two): five benefits, each once per long rest on its own
 * (DDB's single item use is dropped): a second attack as part of an opportunity attack; an
 * opportunity attack even with your reaction spent; a reaction for Advantage on a save against being
 * blinded, charmed, deafened, frightened, stunned or knocked unconscious; a reaction to regain 10 hit
 * points after taking more than 25 damage at once (DDB's heal, or 1 hit point instead of dropping to
 * 0); and a reaction to negate a beheading.
 */
export default class HydraCharm extends DDBEnricherData {

  static REGROW = "Regrowth";

  override get activity(): IDDBActivityData {
    return {
      name: HydraCharm.REGROW,
      activationType: "reaction",
      activationCondition: "When you take more than 25 damage from a single attack or effect. If the damage would reduce you to 0 hit points without killing you outright, you drop to 1 hit point instead and don't regain the 10 hit points: use this anyway to spend the use, and don't apply the healing",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
        healing: DDBEnricherData.basicDamagePart({ customFormula: "10", types: ["healing"] }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Second Head Strike", {
        condition: "When you use your reaction to make an opportunity attack: make a second attack against the same target as part of that reaction",
        period: "lr",
      }),
      itemFeature("Ever-Watchful", {
        condition: "Make an opportunity attack even though you have already used your reaction",
        period: "lr",
      }),
      itemFeature("Steeled Mind", {
        activationType: "reaction",
        condition: "When you are forced to make a saving throw against being blinded, charmed, deafened, frightened, stunned, or knocked unconscious: make it with Advantage",
        period: "lr",
      }),
      itemFeature("Spare Head", {
        activationType: "reaction",
        condition: "When your head would be cut off by an effect, such as a vorpal sword: negate the effect",
        period: "lr",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

}
