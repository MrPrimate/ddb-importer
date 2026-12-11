import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";
import { activityDuration, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Sky Anchor (The Griffon's Saddlebag: Book Two), a +1 spear (DDB's) with a normal throwing range of
 * 40 feet. Once per dawn (DDB's use), after a ranged hit the command word lodges it in the target on
 * a magical chain to a point within 5 feet of you (Anchor Chain): the target can't move farther from
 * the point and is pulled 10 feet closer at the end of each of its turns. After 1 minute, a DC 15
 * Strength check as an action, or your bonus action command word, it comes free, dealing 2d8
 * piercing to the target (Spear Dislodged; DDB's restricted attack, which rolled to hit).
 */
export default class SkyAnchor extends DDBEnricherData {

  static CHECK = "Pull Out the Spear";

  /** DDB's parsed saves and checks stay beside the activities this adds. */
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Anchor Chain", {
        activationType: "special",
        condition: "You hit with a ranged attack using the spear: speak its command word. The target can't move farther from a point on the ground within 5 feet of you and is pulled up to 10 feet closer at the end of each of its turns; an object over 4,000 pounds isn't pulled",
        charges: "1",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      itemProperty("Spear Dislodged", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["piercing"] })],
        activationType: "special",
        condition: "The spear comes free after 1 minute, on a successful DC 15 Strength check, or when you speak its command word again as a bonus action, and is pulled back to the point",
        range: specialRange("The creature the spear was lodged in"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        renameRestrictedAttacks(enricher.data, () => null);
        const system = enricher.data.system as { range?: { value?: number | null }; activities?: Record<string, I5eActivity> };
        if (system.range) system.range.value = 40;
        for (const activity of Object.values(system.activities ?? {})) {
          if (activity.type !== "check") continue;
          activity.name = SkyAnchor.CHECK;
          foundry.utils.setProperty(activity, "activation", { type: "action", value: 1, condition: "A creature within reach of the lodged spear, freeing it from itself or another target on a success", override: true });
          foundry.utils.setProperty(activity, "duration", instantDuration());
        }
      },
    };
  }

}
