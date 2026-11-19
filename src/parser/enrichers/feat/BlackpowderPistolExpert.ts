import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Blackpowder Pistol Expert. Trick Shot is DDB's action (see TrickShot). With AC5e,
 * Deadeye drops the long-range disadvantage for attacks with a Blackpowder Pistol, matched on the
 * base weapon key the item parser derives from DDB's weapon type. Quick Load stays description.
 */
export default class BlackpowderPistolExpert extends DDBEnricherData {

  static BASE_ITEMS = ["blackpowderpistol"];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const baseItems = BlackpowderPistolExpert.BASE_ITEMS.map((item) => `'${item}'`).join(", ");
    return [
      {
        name: "Deadeye",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `noLongDisadvantage; [${baseItems}].includes(item.type?.baseItem)`,
            20,
            "flags.automated-conditions-5e.range",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Attacking at long range doesn't impose Disadvantage on your attack rolls with a Blackpowder Pistol.",
        },
      },
    ];
  }

}
