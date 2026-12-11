import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, activityTemplate, instantDuration, limitedUses, selfRange } from "../data/ActivityShapes";

/**
 * Kyrzin's Ooze: acid and poison resistance and immunity to the poisoned condition (DDB's
 * modifiers). Amorphous (an action, 1 minute of squeezing through 1-inch gaps) and Acid Breath (an
 * action, a 30-foot line 5 feet wide, DC 15 Dexterity, 8d8 acid, half on a success) are each once
 * per dawn, so each has its own use and the item keeps none. The parser built only the breath,
 * spending the item's use, lasting a minute and without half damage.
 */
export default class KyrzinsOoze extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Acid Breath", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 8, types: ["acid"] })],
        onSave: "half",
        activationType: "action",
        condition: "Exhale acid; each creature in the line",
        template: activityTemplate({ type: "line", size: "30", width: "5" }),
        range: selfRange(),
        uses: limitedUses({ max: "1", period: "dawn" }),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      itemFeature("Amorphous", {
        activationType: "action",
        period: "dawn",
        condition: "Speak the command word: you and your gear can move through a space as narrow as 1 inch without squeezing",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
