import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import CrookedMoonPotion from "./_CrookedMoonPotion";
import { activitySave, specialActivation } from "../data/ActivityShapes";

/**
 * Nectar of the Green Man (The Crooked Moon Part One): DDB's Commune with Nature cast, five facts
 * with Heightened Potency, then a DC 15 Wisdom save (automatic success for a creature immune to the
 * Frightened condition) against 8 hours of Disadvantage on attack rolls and ability checks while you
 * can see a forest, an effect to enable while that holds. The cast spends nothing once the nectar
 * is drunk (DDB's spent a potion as well).
 */
export default class NectarOfTheGreenMan extends CrookedMoonPotion {

  static DREAD = "Dread of the Green Man";

  get drinkDuration(): { value: string; units: TDurationUnit } {
    return { value: "8", units: "hour" };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const drink = super.activity;
    return {
      ...drink,
      activationCondition: "Then cast Commune with Nature from the potion. Immunity to the Frightened condition passes the save",
      data: {
        ...drink.data,
        save: activitySave({ ability: ["wis"], dc: "15" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: NectarOfTheGreenMan.DREAD,
        activityMatch: "Drink",
        options: {
          transfer: false,
          durationSeconds: 8 * 3600,
          description: "Disadvantage on attack rolls and ability checks while you can see a forest. Disable this effect while you can't.",
        },
        changes: [helper.ruleDisadvantageChange("attack"), helper.ruleDisadvantageChange("check")],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    setItemCastUses(this.data, { unlimited: ["Commune with Nature"] });
    setItemCastDetails(this.data, {
      "Commune with Nature": {
        activation: specialActivation("Part of drinking the potion; learn all five facts with Heightened Potency"),
      },
    });
  }

}
