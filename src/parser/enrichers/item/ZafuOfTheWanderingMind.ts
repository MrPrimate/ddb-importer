import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemFeature, setItemCastDetails } from "./_ItemActivities";

/**
 * Zafu of the Wandering Mind (The Griffon's Saddlebag: Book One): settling into a meditation on the
 * pillows takes 1 minute; you can talk but not move or act, and can levitate yourself and the pillows up
 * to 5 feet, until you take damage, leave the pillows or end it (Meditate, DDB's utility). Within 100 feet
 * of a pillow, a Bonus Action and a command word shunt them into a pocket dimension or return them within
 * 5 feet of you (Shunt the Pillows). 3 charges, 1d3 back at dawn (DDB's): while meditating, a charge casts
 * arcane eye without ending the meditation; ending it breaks your Concentration on the spell (DDB's cast).
 */
export default class ZafuOfTheWanderingMind extends DDBEnricherData {

  static CONDITION = "While meditating on the pillows, without ending the meditation. If the meditation ends, your Concentration on the spell is broken";

  override get activity(): IDDBActivityData {
    return {
      name: "Meditate",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Settle into a meditation on the pillows: you can hold a light conversation but can't move or take actions, and can levitate yourself and the pillows up to 5 feet. It ends if you take damage, leave the pillows or end it (no action required)",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      noConsumeTargets: true,
      noeffect: true,
      data: { duration: { value: "", units: "spec", special: "Until the meditation ends", override: true } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Shunt the Pillows", {
        activationType: "bonus",
        condition: "Within 100 feet of at least one of the pillows, speak the command word: they are shunted into a pocket dimension. Repeating it returns them softly to an unoccupied space within 5 feet of you",
      }),
      ...castFallbacks([{ spell: "Arcane Eye", charges: 1, condition: ZafuOfTheWanderingMind.CONDITION }]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Arcane Eye": {
        activation: { type: "action", value: 1, condition: ZafuOfTheWanderingMind.CONDITION },
      },
    });
    dropCastFallbacks(this, ["Arcane Eye"]);
  }

}
