import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Winter's Embrace (The Griffon's Saddlebag: Book One): a Breastplate with DDB's Resistance to Cold and
 * Fire damage, whose wearer ignores the extra cost of Difficult Terrain made of ice or snow. Once per dawn
 * (DDB's cast on its own use) it casts ice storm as a level 6 spell at save DC 16, centered on a point
 * within 5 feet of you, and you are immune to its effects.
 */
export default class WintersEmbrace extends DDBEnricherData {

  static CONDITION = "The storm is centered on a point within 5 feet of you, and you are immune to its effects";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const fallback = castFallbacks([{ spell: "Ice Storm", dc: 16, condition: `Level 6. ${WintersEmbrace.CONDITION}` }]);
    for (const activity of fallback) {
      foundry.utils.setProperty(activity, "overrides.addActivityConsume", true);
      foundry.utils.setProperty(activity, "overrides.noConsumeTargets", false);
      foundry.utils.setProperty(activity, "overrides.data.uses", { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    }
    return fallback;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Ice Storm": {
        level: 6,
        dc: 16,
        range: { value: "5", units: "ft" },
        activation: { type: "action", value: 1, condition: WintersEmbrace.CONDITION },
      },
    });
    dropCastFallbacks(this, ["Ice Storm"]);
  }

}
