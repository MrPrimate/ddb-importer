import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";

/**
 * Amethyst Die (Flee, Mortals!): 3 charges regaining all at dawn (DDB's). A charge adds a d6 to an
 * ability check, attack roll or saving throw, then you take psychic damage equal to twice the
 * number rolled. DDB's modifier puts a permanent d6 on every ability check, so it is dropped: the
 * activity rolls the d6 to add by hand, and Psychic Backlash takes twice it as the situational bonus.
 */
export default class AmethystDie extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Psionic Boost",
      activationType: "special",
      activationCondition: "When you make an ability check, attack roll or saving throw: add the d6 to the d20 roll",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        roll: { prompt: false, visible: true, formula: "1d6", name: "Psionic Boost" },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Psychic Backlash", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        selfTarget: true,
        condition: "Immediately after the boosted roll is resolved: enter twice the number rolled on the d6 as the situational bonus",
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["psychic"] })],
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

}
