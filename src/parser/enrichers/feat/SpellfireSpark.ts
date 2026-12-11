import DDBEnricherData from "../data/DDBEnricherData";
import { activationPatch } from "../data/ActivityShapes";

export default class SpellfireSpark extends DDBEnricherData {


  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Sacred Flame",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: false,
          generateSpell: true,
        },
        overrides: {
          noConsumeTargets: true,
          addSpellUuid: "Sacred Flame",
          data: {
            spell: {
              spellbook: true,
            },
          },
        },
      },
      {
        init: {
          name: "Sacred Flame (Bonus Action)",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateConsumption: true,
          generateSpell: true,
          generateActivation: true,
        },
        overrides: {
          addItemConsume: true,
          addSpellUuid: "Sacred Flame",
          data: {
            spell: {
              spellbook: true,
            },
            activation: activationPatch({
              type: "bonus",
              override: true,
            }),
          },
        },
      },
    ];
  }

  // get addAutoAdditionalActivities() {
  //   return true;
  // }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "feat",
        name: "Spellfire Spark",
        max: "@prof",
        period: "lr",
      }),
      retainOriginalConsumption: true,
    };
  }

}
