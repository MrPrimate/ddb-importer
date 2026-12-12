import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonPotion from "./_CrookedMoonPotion";
import { itemFeature } from "./_ItemActivities";

/**
 * Tincture of Mourning (The Crooked Moon Part One): Immunity to the Charmed condition for an hour,
 * suppressing it if already Charmed, while your wailing keeps you from being silent. With
 * Heightened Potency Friendly creatures within 10 feet are immune as well, from an activity of its
 * own (linked to Drink, midi-qol would apply it to every drinker): with Aura Effects it puts the
 * aura on you, otherwise it applies the immunity to them, which they delete on leaving.
 */
export default class TinctureOfMourning extends CrookedMoonPotion {

  static SHARED = "Heightened Potency: Shared Grief";

  get drinkDuration(): { value: string; units: TDurationUnit } {
    return { value: "1", units: "hour" };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const aura = DDBEnricherData.AutoEffects.effectModules().auraeffectsInstalled;
    return [
      itemFeature(TinctureOfMourning.SHARED, aura
        ? {
          condition: "Heightened Potency: Friendly creatures within 10 feet of you, while the tincture lasts",
          effects: true,
        }
        : {
          condition: "Heightened Potency: creatures within 10 feet of you that are Friendly to you, while the tincture lasts",
          targetCreature: true,
          targetCount: "",
          rangeSpecial: "Within 10 feet",
          effects: true,
        }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const description = "Heightened Potency: Immunity to the Charmed condition while within 10 feet of the tincture's drinker, who is Friendly to you.";
    const immunity = DDBEnricherData.ChangeHelper.conditionImmunityChange("charmed");
    return [
      {
        name: "Tincture of Mourning",
        activityMatch: "Drink",
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Immunity to the Charmed condition (one you have is suppressed); your continued wailing prevents you from being silent.",
        },
        changes: [immunity],
      },
      {
        name: TinctureOfMourning.SHARED,
        activityMatch: TinctureOfMourning.SHARED,
        auraeffectsNever: true,
        options: { transfer: false, durationSeconds: 3600, description: `${description} Delete it when you leave the area.` },
        changes: [immunity],
      },
      {
        name: TinctureOfMourning.SHARED,
        activityMatch: TinctureOfMourning.SHARED,
        auraeffectsOnly: true,
        options: { transfer: false, durationSeconds: 3600, description },
        changes: [immunity],
        daeStackable: "noneNameOnly",
        auraeffects: {
          applyToSelf: false,
          bestFormula: "",
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: false,
          distanceFormula: "10",
          disposition: 1,
          evaluatePreApply: true,
          overrideName: "",
          script: "",
        },
      },
    ];
  }

}
