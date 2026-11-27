import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The next attack roll against the caster has -10 to hit, then the spell ends: AC5e's `once`
 * grants bonus, or midi's grants bonus removed by DAE after the caster is attacked; natively the
 * penalty is applied by hand.
 */
export default class TransientBulwark extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Transient Bulwark",
        daeSpecialDurations: ["isAttacked"],
        options: {
          description: "A fragile, invisible shield protects you: the next attack roll against you has a -10 penalty, and then the spell ends.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("-10", 20, "flags.midi-qol.grants.attack.bonus.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("bonus=-10; once", 20, "flags.automated-conditions-5e.grants.attack.bonus"),
        ],
      },
    ];
  }

}
