import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron feat. Powerful Focus rerolls 1s and 2s on cantrip damage dice; with AC5e
 * that is an opt-in die modifier on cantrip damage, as only the player knows a Staff was the
 * focus. The DDB actions supply the Arcane Artillery and Explosive Casting activities.
 */
export default class StaffExpert extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Powerful Focus",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "modifier=r<=2; optin; isCantrip",
            20,
            "flags.automated-conditions-5e.damage.modifier",
          ),
        ],
      },
    ];
  }

}
