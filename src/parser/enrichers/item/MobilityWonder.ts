import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * Mobility Wonder (Forgotten Realms: Adventures in Faerûn): once wound, for 24 hours your Speed is
 * 30 feet. DDB's speed modifier became a transfer effect active whenever the wonder is equipped,
 * wound or not; it applies from the wind-up for its 24 hours instead.
 */
export default class MobilityWonder extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Wind Up",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Wind it with its key, taking the Utilize action each turn",
      data: {
        range: selfRange(),
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mobility Wonder: Wound",
        activityMatch: "Wind Up",
        options: { transfer: false, durationSeconds: 86400 },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.movement.speeds.walk"),
        ],
      },
    ];
  }

}
