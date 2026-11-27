import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The caster's Speed increases by 20 feet. The +2 AC against Large or larger attackers is AC5e's -2
 * to their attack rolls (on a grants flag the attacker is the rolling actor); natively it and not
 * provoking their Opportunity Attacks are text.
 */
export default class Giantdodge extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Giantdodge",
        options: {
          description: "Your Speed increases by 20 feet. You have a +2 bonus to AC against attacks made by Large or larger creatures, and you don't provoke Opportunity Attacks from them.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("20"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`bonus=-2; ['lg', 'huge', 'grg'].includes(rollingActor.traits.size)`, 20, "flags.automated-conditions-5e.grants.attack.bonus"),
        ],
      },
    ];
  }

}
