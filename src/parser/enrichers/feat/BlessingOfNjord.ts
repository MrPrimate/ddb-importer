import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Blessing of Njord: Njord's Protection's Swim Speed equals your Speed. DDB sends a
 * `set speed-swimming 30` modifier that neither the speed parser nor the feat effects read, so a
 * transfer effect sets it from the walking speed. Water breathing and the cold saves are
 * description; Find Steed comes from DDB.
 */
export default class BlessingOfNjord extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Njord's Protection",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.swim"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You can breathe water, have a Swim Speed equal to your Speed, and automatically succeed on saves against extreme cold while submerged.",
        },
      },
    ];
  }

}
