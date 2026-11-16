import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron feat. Close-Range Focus rerolls 1s and 2s on cantrip damage dice; with AC5e
 * that is an opt-in die modifier on cantrip damage, as only the player knows the Rod was the
 * focus and the target was within 20 feet. The DDB actions supply the activities.
 */
export default class RodExpert extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Close-Range Focus",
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
