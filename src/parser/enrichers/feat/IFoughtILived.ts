import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cthulhu by Torchlight I Fought, I Lived. Defiant Strike maximises the damage of a spell or weapon
 * attack that hits while you are Bloodied, once per long rest: with AC5e it is an opt-in in the
 * damage dialog that spends the feat's use (it reads dnd5e's Bloodied status, so that setting must
 * be on); the Maximum Damage macro activity works it out otherwise. Defiant Strike and Indomitable
 * Heart are DDB's actions.
 */
export default class IFoughtILived extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.maximumDamageActivity({
        id: "ddbIFILDefStMax1",
        condition: "You are Bloodied and hit with a spell or weapon attack",
        parameters: {
          title: "Defiant Strike",
          sources: [{ type: "any" }],
          activityTypes: ["attack"],
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Defiant Strike",
        description: "While you are Bloodied, when you hit with a spell or weapon attack you can treat its damage roll as the maximum possible, once per long rest. Needs dnd5e's Bloodied status.",
        condition: [
          `usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}`,
          "rollingActor.statuses.bloodied && (actionType.mwak || actionType.rwak || actionType.msak || actionType.rsak)",
        ].join("; "),
        optin: true,
      }),
    ];
  }

}
