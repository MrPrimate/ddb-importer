import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Grim Hollow armor whose attunement lets you halve one kind of damage as a Reaction (Armor of
 * Zombie Flesh, Second Skin): the parsed reaction, named and shown only while attuned. The halving
 * is applied in the damage dialog.
 *
 * abstract keeps the barrel builder from exporting it as an enricher.
 */
export default abstract class GrimHollowHalvingArmor extends DDBEnricherData {

  abstract get reactionName(): string;

  abstract get reactionCondition(): string;

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: this.reactionName,
      activationType: "reaction",
      activationCondition: this.reactionCondition,
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
        visibility: { requireMagic: true },
      },
    };
  }

}
