import DDBEnricherData from "../data/DDBEnricherData";

/**
 * World of Warcraft Fists of Fury. Clean Hits treats a 1 on a damage die as a 2 for attacks with an
 * Unarmed Strike or a Light weapon; it can only help, so with AC5e it is an always-on `min2` damage
 * dice modifier on those attacks rather than an opt-in. Combo Strikes counts earlier melee hits on
 * the creature this turn, which nothing tracks, so DDB's description activities are kept.
 */
export default class FistsOfFury extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Clean Hits",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "modifier=min2; (actionType.mwak || actionType.rwak) && (itemProperties.lgt || item.identifier === 'unarmed-strike')",
            20,
            "flags.automated-conditions-5e.damage.modifier",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Treat any 1 on a damage die as a 2 for attacks with an Unarmed Strike or a Light weapon.",
        },
      },
    ];
  }

}
