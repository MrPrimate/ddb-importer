import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Grand Friendship (Obojima: Tales from the Tall Grass): divided among up to eight creatures, it
 * gives each of them a 60-foot flying speed for 24 hours, but only while holding hands with all the
 * others who drank it. Drink applies to up to eight creatures a 24-hour tracker and a separate fly
 * speed effect, turned off by hand while they let go: Foundry stops expiring a disabled effect, so
 * the tracker keeps the time. The flight comes first, as dnd5e's apply tray preselects only the
 * first effect.
 */
export default class GrandFriendship extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "creature",
      targetCount: "8",
      activationCondition: "Divided among two to eight creatures; apply both effects to each",
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Grand Friendship: Flight",
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly")],
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "A flying speed of 60 feet, only while holding hands with all other creatures that drank the potion: disable this effect while you are not. A disabled effect does not expire, so delete it when Grand Friendship ends.",
        },
      },
      {
        name: "Grand Friendship",
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "For 24 hours you have a flying speed of 60 feet while holding hands with all other creatures that drank the potion (see Grand Friendship: Flight).",
        },
      },
    ];
  }

}
