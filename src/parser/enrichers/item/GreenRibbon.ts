import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Green Ribbon (The Crooked Moon Part One).
 *
 * - A +5 bonus to Death Saving Throws while worn (DDB's modifier has no effect).
 * - Ribbon's Mending: a Reaction on dropping to 0 Hit Points, regaining half your level (minimum 1),
 *   spending the ribbon's use, regained at dusk or (by hand) on a 20 on a Death Saving Throw.
 * - Instant Attunement is described; Curse of the Ribbon's penalty to other creatures' Death Saving
 *   Throws within 60 feet, rising with each Mending, is applied by hand.
 */
export default class GreenRibbon extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Ribbon's Mending",
      activationType: "reaction",
      activationCondition: "You drop to 0 Hit Points. The use returns at dusk, or when you roll a 20 on the d20 for a Death Saving Throw (restore it by hand). Curse of the Ribbon's penalty then increases by 1",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "max(1, floor(@details.level / 2))", types: ["healing"] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Curse of the Ribbon", {
        condition: "Creatures other than you within 60 feet of you subtract 1 + the number of times you have used Ribbon's Mending from their Death Saving Throws",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Green Ribbon",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+5 bonus to Death Saving Throws while you wear the ribbon.",
        },
        changes: [DDBEnricherData.ChangeHelper.signedAddChange("5", 20, "system.attributes.death.roll.bonus")],
      },
    ];
  }

}
