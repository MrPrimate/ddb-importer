import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Canden and Moon's Master Cut, the "Master Cut: Defensive Stance" DDB action: when hit by
 * an attack, a reaction gives +5 AC until the start of your next turn, including against the
 * triggering attack. Whether the bonus turns that hit into a miss is left to the table.
 */
export default class MasterCutDefensiveStance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "You are hit by an attack",
      targetType: "self",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Defensive Stance",
        activityMatch: "Master Cut: Defensive Stance",
        options: {
          expiry: "sourceStart",
          description: "+5 bonus to AC until the start of your next turn, including against the triggering attack.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("5", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
