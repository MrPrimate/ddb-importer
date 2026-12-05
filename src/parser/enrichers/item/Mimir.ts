import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, finishOwnUseCasts, itemFeature, itemUses } from "./_ItemActivities";

/**
 * Mimir (Planescape: Adventures in the Multiverse): toss it as a bonus action and it floats near
 * you (a creature can grab it with an action: an unarmed strike against AC 22 or a DC 22
 * Dexterity (Acrobatics) check); seize and stow it as a bonus action. While it floats it answers
 * questions about the planes, and casts legend lore as an action once per dawn (DDB's item spell or
 * the one read from the description, with DDB's dawn use moved onto the cast). Without the spell in the compendium, an Esoteric Knowledge utility spends
 * the item's use instead.
 */
export default class Mimir extends DDBEnricherData {

  static FALLBACK = "Esoteric Knowledge";

  static CASTS = [{
    spell: "Legend Lore",
    activation: { type: "action" as const, value: 1, condition: "While the mimir floats; it speaks the lore aloud" },
  }];

  override get activity(): IDDBActivityData {
    return {
      name: "Toss the Mimir",
      activationType: "bonus",
      activationCondition: "It floats 1d3 feet from you; another creature can grab it as an action with an unarmed strike against AC 22 or a DC 22 Dexterity (Acrobatics) check",
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Seize the Mimir", {
        activationType: "bonus",
        condition: "Seize and stow the floating mimir",
      }),
      itemFeature(Mimir.FALLBACK, {
        activationType: "action",
        condition: "While the mimir floats: cast legend lore; it speaks the lore aloud",
        charges: "1",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, Mimir.CASTS);
    dropCastFallback(this, Mimir.CASTS[0].spell, Mimir.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    // the fallback spends the item's dawn use, kept spent across a re-import until the cast takes it
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }

}
