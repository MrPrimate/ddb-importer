import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Shadow Tag (The Griffon's Saddlebag: Book Two), a coin: an action tosses it into the shadow of a
 * creature you can see within 10 feet, tagging it for 24 hours and leaving a dark copy in your hand
 * that points toward the shadow within 1000 feet (Tag Shadow). Destroying the dark coin (an action)
 * teleports you to within 5 feet of the tagged creature (Shadow Step), or instead makes it save (DC 15
 * Charisma, which it can choose to fail) or teleport to within 15 feet of you (Shadow Pull). Tossing
 * the coin spends its one use (the item is the dark copy from then on); destroying the dark coin means
 * deleting the item, and if it instead lasts 24 hours the coin has a 50 percent chance to return
 * (restore the use, else delete the item). DDB's save, centred on you, is replaced.
 */
export default class ShadowTag extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const destroy = "While the dark coin's eyes look toward the tagged creature's shadow (within 1000 feet), grasp the coin and speak its command word, destroying it (delete the item)";
    return [
      itemFeature("Tag Shadow", {
        activationType: "action",
        condition: "Whisper the command word and toss the coin into the shadow of a creature you can see: the coin dissolves and a dark copy appears in your hand. It lasts 24 hours or until destroyed; if it lasts the full duration, there is a 50 percent chance the coin returns (restore the use), otherwise delete the item",
        range: feetRange("10"),
        charges: "1",
        targetCreature: true,
        duration: activityDuration({ units: "hour", value: "24" }),
      }),
      itemFeature("Shadow Step", {
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activationType: "action",
        condition: `${destroy}: teleport to an unoccupied space within 5 feet of the tagged creature`,
        range: feetRange("1000"),
      }),
      itemProperty("Shadow Pull", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], dc: "15" },
        activationType: "action",
        condition: `${destroy}: on a failed save (it can choose to fail), the tagged creature teleports to an unoccupied space on solid ground you can see within 15 feet of you`,
        range: feetRange("1000"),
        noeffect: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
