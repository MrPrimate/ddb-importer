import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB's melee spell attack is right (6d4 Acid, 2d4 more per slot level above 3rd). A creature hit
 * has -3 AC for an hour, floored at AC 10 with dnd5e's AC minimum (which would also lift a creature
 * already below AC 10, which the penalty leaves alone, so the description says to remove the effect
 * then). Corroding a nonmagical
 * metal object is text.
 */
export default class RustingGrasp extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Rusting Grasp: Corroded",
        options: {
          durationSeconds: 3600,
          description: "Potent acid corrodes your defences: -3 to AC for 1 hour, to a minimum of AC 10. If your AC was already below 10, it is unchanged: remove this effect.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("-3", 20, "system.attributes.ac.bonus"),
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "system.attributes.ac.min"),
        ],
      },
    ];
  }

}
