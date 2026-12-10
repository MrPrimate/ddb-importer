import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Mythallar Bracelet (Netheril's Fall): three beads; a Magic action plucks one for Advantage on
 * Strength (Athletics) checks for 1 minute, and the bracelet loses its magic once all three are
 * gone. DDB's Advantage was an always-on transfer effect and the beads were not counted: three item
 * uses with no recovery, the Advantage applied by the pluck.
 */
export default class MythallarBracelet extends DDBEnricherData {

  static PLUCK = "Pluck a Bead";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MythallarBracelet.PLUCK,
      activationType: "action",
      addItemConsume: true,
      itemConsumeValue: "1",
      targetSelf: true,
      data: {
        range: selfRange(),
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mythallar Bead",
        activityMatch: MythallarBracelet.PLUCK,
        options: { transfer: false, durationSeconds: 60, description: "Advantage on Strength (Athletics) checks." },
        changes: [DDBEnricherData.ChangeHelper.skillRollModeChange("ath", DDBEnricherData.ChangeHelper.ADVANTAGE)],
      },
    ];
  }

  // the three beads, never restored
  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
