import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Mimir (Planescape: Adventures in the Multiverse): toss it as a bonus action and it floats near
 * you (a creature can grab it with an action: an unarmed strike against AC 22 or a DC 22
 * Dexterity (Acrobatics) check); seize and stow it as a bonus action. While it floats it answers
 * questions about the planes, and casts legend lore as an action once per dawn (DDB's item spell or
 * the one read from the description, with DDB's dawn use moved onto the cast).
 */
export default class Mimir extends DDBEnricherData {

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
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Seize the Mimir", {
        activationType: "bonus",
        condition: "Seize and stow the floating mimir",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, Mimir.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
