import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Helm of the Justicars (The Griffon's Saddlebag: Book Two): +1 AC and Advantage on saves against
 * spells and magical effects (DDB's effect, with its AC5e and midi flags), which also takes the
 * Disadvantage on spell attacks against you (AC5e and midi). 12 charges, 2d6 back at dawn (DDB's).
 * When a spell affects you, a reaction learns its level and spends any number of charges (at least
 * 1); as many as its level (a cantrip counts as 1st) and you are unaffected: DDB's reaction, scaled
 * by charges.
 */
export default class HelmOfTheJusticars extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Nullify Spell",
      activationType: "reaction",
      activationCondition: "When you are affected by a spell: learn its level and spend any number of charges (minimum 1). If they equal or exceed the spell's level (a cantrip counts as 1st), you are unaffected by it",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "12",
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        noCreate: true,
        options: {
          description: "+1 to AC. Advantage on saving throws against spells and other magical effects, and spell attacks have Disadvantage against you.",
        },
        // DDB's effect already carries the save Advantage for AC5e and midi
        ac5eChanges: [
          helper.ac5eChange("actionType.msak || actionType.rsak", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
        midiChanges: [
          helper.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.msak"),
          helper.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.rsak"),
        ],
      },
    ];
  }

}
