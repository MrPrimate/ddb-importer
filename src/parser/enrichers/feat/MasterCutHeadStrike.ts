import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Toraf and Bolder's Master Cut, the "Master Cut: Head Strike" DDB action: on a hit, the
 * target has disadvantage on the next attack roll it makes before the end of its next turn.
 */
export default class MasterCutHeadStrike extends DDBEnricherData {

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
        name: "Head Strike",
        activityMatch: "Master Cut: Head Strike",
        options: {
          expiry: "targetEnd",
          description: "Disadvantage on the next attack roll made before the end of its next turn. Without DAE or AC5e the effect lasts for every attack until then.",
        },
        // DAE and AC5e each end the effect after the one attack; the native expiry is the ceiling
        daeSpecialDurations: ["1Attack"],
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
      },
    ];
  }

}
