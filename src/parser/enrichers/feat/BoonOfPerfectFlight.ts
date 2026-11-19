import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Boon of Perfect Flight. DDB's Fly Speed is a plain "set speed-flying" modifier, which
 * neither the speed parser (innate speeds only) nor the feat effect pass picks up, so the 40 feet
 * and hover are this effect. The ability increase comes from DDB; Graceful Fall is description.
 */
export default class BoonOfPerfectFlight extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Boon of Perfect Flight",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "system.attributes.movement.speeds.fly"),
          DDBEnricherData.ChangeHelper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
        options: {
          transfer: true,
          description: "You have a Fly Speed of 40 feet and can hover.",
        },
      },
    ];
  }

}
