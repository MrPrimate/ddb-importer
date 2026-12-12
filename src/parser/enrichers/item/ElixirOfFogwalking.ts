import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import CrookedMoonPotion from "./_CrookedMoonPotion";
import { actionActivation, bonusActivation } from "../data/ActivityShapes";

/**
 * Elixir of Fogwalking (The Crooked Moon Part One): for 10 minutes (an hour with Heightened Potency,
 * Drink's second effect) fog and smoke don't hinder your vision, and DDB's Fog Cloud (no Concentration) and Misty Step
 * casts can each be made three times; Misty Step only when the teleport begins or ends in fog. The
 * casts spend their own three uses (DDB's each spent a potion), which nothing restores: a fresh
 * potion's casts are restored by hand. Heightened Potency's Resistance after each Misty Step is
 * its own activity.
 */
export default class ElixirOfFogwalking extends CrookedMoonPotion {

  static RESISTANCE = "Heightened Potency: Misty Step Resistance";

  override get chooseDrinkEffect(): boolean {
    return true;
  }

  /** DDB's empty 10 minute effect is replaced by the two Fogwalking effects. */
  override get clearAutoEffects(): boolean {
    return true;
  }

  get drinkDuration(): { value: string; units: TDurationUnit } {
    return { value: "10", units: "minute" };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ElixirOfFogwalking.RESISTANCE, {
        condition: "Heightened Potency only: after you cast Misty Step with the potion, until the start of your next turn",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Fogwalking",
        activityMatch: "Drink",
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "Fog and smoke don't hinder your vision.",
        },
      },
      {
        name: "Fogwalking (Heightened Potency)",
        activityMatch: "Drink",
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Fog and smoke don't hinder your vision. Heightened Potency: 1 hour, and Resistance after each Misty Step from the potion.",
        },
      },
      {
        name: ElixirOfFogwalking.RESISTANCE,
        activityMatch: ElixirOfFogwalking.RESISTANCE,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Resistance to Bludgeoning, Piercing, and Slashing damage until the start of your next turn.",
        },
        changes: ["bludgeoning", "piercing", "slashing"].map((type) => helper.damageResistanceChange(type)),
      },
    ];
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    setItemCastUses(this.data, { limited: ["Fog Cloud", "Misty Step"], max: "3" });
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      // three casts per potion, restored only by drinking another
      if (activity.type === "cast" && activity.uses?.max === "3") activity.uses.recovery = [];
    }
    setItemCastDetails(this.data, {
      "Fog Cloud": {
        ignoreProperties: ["concentration"],
        activation: actionActivation("While the potion lasts (10 minutes, or 1 hour with Heightened Potency)"),
      },
      "Misty Step": { activation: bonusActivation("While the potion lasts (10 minutes, or 1 hour with Heightened Potency); the teleportation must begin or end in an area of fog") },
    });
  }

}
