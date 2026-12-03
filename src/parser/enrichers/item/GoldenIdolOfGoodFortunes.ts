import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Golden Idol of Good Fortunes (Arcana Unleashed, and the "(DMLS)" play-along reprint): augury and
 * globe of invulnerability once per dawn each, and Transform Valuables (a Magic action touching a
 * nonmagical trade bar or gemstone) at will, as the official idol. DDB's record shares one pool of
 * two dawn uses between both casts and the transformation; each cast gets its own use instead, with
 * a "Cast <Spell>" utility when the spell is missing from the compendium. The +1 AC is DDB's.
 */
export default class GoldenIdolOfGoodFortunes extends DDBEnricherData {

  static CASTS = [
    // the spell's 1-minute casting time, which the fallback for a missing spell keeps too
    { spell: "Augury", activation: { type: "minute" as const, value: 1, condition: "" } },
    { spell: "Globe of Invulnerability", activation: { type: "action" as const, value: 1, condition: "While holding the idol" } },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Transform Valuables",
      activationType: "action",
      noConsumeTargets: true,
      activationCondition: "While holding the idol: touch a nonmagical trade bar or gemstone, which becomes coins of its value",
      targetType: "object",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [...ownUseCastFallbacks(GoldenIdolOfGoodFortunes.CASTS), ...ownUseCasts(this, GoldenIdolOfGoodFortunes.CASTS)];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, GoldenIdolOfGoodFortunes.CASTS);
    dropOwnUseCastFallbacks(this, GoldenIdolOfGoodFortunes.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      // each cast's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
