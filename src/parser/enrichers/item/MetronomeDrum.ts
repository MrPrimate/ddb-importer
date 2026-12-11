import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, activitySave, activityTarget, activityTemplate, selfRange } from "../data/ActivityShapes";

/**
 * Metronome Drum (One-Shot Wonders: Holiday Adventure Pack): played as an action, once a day up to
 * three Humanoids within a 30-foot Emanation make a DC 14 save or are Charmed and Friendly for 1 hour
 * or until you stop playing. The text names no ability; Wisdom, as charm saves are. DDB's parse was a
 * utility applying Charmed with no save and no daily use. A target fighting you or your allies saves
 * with Advantage, and knows it was charmed when the condition ends (by hand).
 */
export default class MetronomeDrum extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hypnotic Beat",
      activationType: "action",
      activationCondition: "Play the drum: targets you or your allies are fighting make the save with Advantage",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        save: activitySave({ ability: ["wis"], dc: "14" }),
        range: selfRange(),
        target: activityTarget({
          type: "creature",
          count: "3",
          choice: true,
          special: "Up to three Humanoids in the Emanation",
          template: activityTemplate({ type: "radius", size: "30" }),
        }),
        duration: activityDuration({ units: "hour", value: "1", special: "Or until you stop playing the drum" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
