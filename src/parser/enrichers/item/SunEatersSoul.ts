import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Sun Eater's Soul (Flee, Mortals!): two features, each three times per dusk on its own uses. A
 * reaction halves the damage of an attack hitting a creature you can see within 30 feet (the parse
 * gave it a 30-foot area). Sun Eater's Grace: when your spell restores hit points, a creature
 * attuned to the Sun Eater's Mind within 30 feet regains as many, entered as the situational bonus.
 */
export default class SunEatersSoul extends DDBEnricherData {

  static USES = { spent: 0, max: "3", recovery: [{ period: "dusk" as TLimitedUsePeriod, type: "recoverAll" as const, formula: "" }] };

  override get activity(): IDDBActivityData {
    return {
      name: "Halve Damage",
      activationType: "reaction",
      activationCondition: "When a creature you can see within 30 feet is hit with an attack: it takes half the attack's damage",
      overrideActivation: true,
      noTemplate: true,
      targetType: "creature",
      targetCount: 1,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        range: feetRange("30"),
        uses: SunEatersSoul.USES,
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Sun Eater's Grace", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: SunEatersSoul.USES,
          duration: instantDuration(),
        },
      }, {
        generateHealing: true,
        healingPart: DDBEnricherData.basicDamagePart({ bonus: "0", types: ["healing"] }),
        activationOverride: {
          type: "special",
          value: null,
          condition: "When you cast a spell that restores hit points to a creature: heal a creature within 30 feet who is attuned to the Sun Eater's Mind, entering the same number as the situational bonus",
        },
        rangeOverride: feetRange("30"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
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
