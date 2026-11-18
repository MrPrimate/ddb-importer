import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Toraf and Bolder's Master Cut, the "Master Cut: Torso Strike" DDB action: on a hit, the
 * target can't speak until the start of your next turn. Its minute of immunity afterwards is left
 * to the table.
 */
export default class MasterCutTorsoStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "You hit with a melee weapon attack made with the -5 penalty",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: { override: true, units: "spec", special: "Melee weapon reach" },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Torso Strike",
        activityMatch: "Master Cut: Torso Strike",
        options: {
          expiry: "sourceStart",
          description: "Can't speak until the start of the striker's next turn, then immune to Torso Strike for 1 minute.",
        },
      },
    ];
  }

}
