import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { activityDuration, damagePatch } from "../data/ActivityShapes";

/**
 * Marsilea sp. Potion (Dr Dhrolin's Dictionary of Dinosaurs): drinking it gives Advantage on
 * Dexterity saves for 24 hours; the "Incorrectly Harvested" record also deals 2d4 psychic damage.
 * DDB's parse dealt the psychic damage for both and gave no Advantage. Harvest is the DC 14 Nature
 * check that keeps out the wrong parts.
 */
export default class MarsileaSpPotion extends DDBEnricherData {

  static DRINK = "Drink";

  get toxic(): boolean {
    return (/Incorrectly Harvested/i).test(this.ddbName);
  }

  override get type(): IDDBActivityType {
    return this.toxic ? DDBEnricherData.ACTIVITY_TYPES.DAMAGE : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MarsileaSpPotion.DRINK,
      data: {
        duration: activityDuration({ units: "hour", value: "24" }),
        ...(this.toxic
          ? { damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["psychic"] })] }) }
          : {}),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Harvest the Plant", {
        ability: "int",
        skill: "nat",
        dc: "14",
        activationType: "special",
        self: true,
        condition: "When harvesting the plant as an ingredient: on a failure the wrong parts are included (Incorrectly Harvested)",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Neurotoxic Stimulant",
      activityMatch: MarsileaSpPotion.DRINK,
      options: { transfer: false, durationSeconds: 86400, description: "Advantage on Dexterity saving throws." },
      changes: [DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("dex")],
    }];
  }

}
