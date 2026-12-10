import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Sun Eater's Mind (Flee, Mortals!): two features, each three times per dusk on its own uses. Pierce
 * Mind: a reaction when a creature within 60 feet makes a spell attack against you or casts a spell
 * forcing your save; your next attack against it before the end of your next turn is a critical
 * hit. Sun Eater's Gift: a bonus action swaps places with a willing creature attuned to the Sun
 * Eater's Soul within 30 feet.
 */
export default class SunEatersMind extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pierce Mind",
      activationType: "reaction",
      activationCondition: "When a creature you can see within 60 feet makes a spell attack against you or casts a spell that forces your saving throw: your next attack against it before the end of your next turn is a critical hit",
      overrideActivation: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "3", recovery: [{ period: "dusk", type: "recoverAll", formula: "" }] },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // a swap moves both creatures, which a teleport activity cannot do
      itemFeature("Sun Eater's Gift", {
        activationType: "bonus",
        condition: "Swap places with a willing creature within 30 feet who is attuned to the Sun Eater's Soul: move both tokens",
        period: "dusk",
        periodUses: "3",
        range: { value: "30", units: "ft" },
        targetCreature: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // each feature's own spent uses survive a re-import
      retainActivityUseSpent: true,
    };
  }

}
