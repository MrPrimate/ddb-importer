import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemActivity } from "./_ItemActivities";
import { durationPatch, instantDuration } from "../data/ActivityShapes";

/**
 * Crown of the Wrath Bringer (Bigby Presents: Glory of the Giants): when you hit a creature with an
 * attack roll, you can spend one Hit Die (the largest, as dnd5e cannot ask) and it takes that much
 * psychic damage (Vicious Terror). Invoking the rune casts fear (DC 15) once per dawn, lasting 1
 * minute without concentration (DDB's item spell or the one read from the description).
 */
export default class CrownOfTheWrathBringer extends DDBEnricherData {

  static CASTS = [{
    spell: "Fear",
    dc: 15,
    duration: durationPatch({ units: "minute" as const, value: "1", special: "" }),
    ignoreProperties: ["concentration"],
  }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Vicious Terror", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "You hit a creature with an attack roll",
        noConsumeTargets: true,
        additionalConsumptionTargets: [{
          type: "hitDice",
          target: "largest",
          value: "1",
          scaling: { mode: "", formula: "" },
        } as I5eConsumptionTarget],
        targetType: "creature",
        targetCount: "1",
        data: {
          range: { value: null, units: "spec", special: "The creature you hit", override: true },
          duration: instantDuration(),
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd", types: ["psychic"] })] },
        },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, CrownOfTheWrathBringer.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
