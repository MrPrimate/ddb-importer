import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityDuration, activityRange, limitedUses } from "../data/ActivityShapes";

/**
 * Dekella, Bident of Thassa (Mythic Odysseys of Theros): a +3 trident with an extra 2d10 cold on a
 * hit (DDB's modifiers). Command the Deep raises or calms the sea within a mile for an hour, once
 * per dusk; it also casts dominate monster (DC 18) on a beast or monstrosity with an innate
 * swimming speed, once per dusk; Aquatic Metamorphosis casts true polymorph (DC 18) into a
 * creature with an innate swimming speed, once per dusk (both casts are DDB's item spells or the
 * ones read from the description). Each property has its own use, so the item keeps none, and the
 * attack loses the hour the parser read from Command the Deep. DDB's 60-foot swimming speed is the
 * Piety 10+ blessing, granted unconditionally by its modifier.
 */
export default class DekellaBidentOfThassa extends DDBEnricherData {

  static DOMINATE = "Dominate Monster";

  static POLYMORPH = "True Polymorph";

  override get activity(): IDDBActivityData {
    return { data: { duration: activityDuration({ units: "", value: null }) } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Command the Deep", {
        activationType: "action",
        period: "dusk",
        condition: "Change the sea within 1 mile of you: strong winds, heavy rain and violent waves, or calm a storm",
        range: activityRange({ units: "mi", value: "1" }),
        duration: activityDuration({ units: "hour", value: "1" }),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    const target = (special: string): Omit<I5eActivityTarget, "override"> => ({
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
      affects: { count: "1", type: "creature", choice: false, special },
      prompt: false,
    } as Omit<I5eActivityTarget, "override">);
    // a live munch ships the casts, spending pooled item uses
    setItemCastUses(data, { limited: [DekellaBidentOfThassa.DOMINATE, DekellaBidentOfThassa.POLYMORPH], period: "dusk" });
    setItemCastDetails(data, {
      [DekellaBidentOfThassa.DOMINATE]: { dc: 18, target: target("A beast or monstrosity that has an innate swimming speed") },
      [DekellaBidentOfThassa.POLYMORPH]: { dc: 18, target: target("Turned into a kind of creature that has an innate swimming speed") },
    });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
