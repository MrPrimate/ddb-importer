import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Pollinator Carapace (The Griffon's Saddlebag: Book Two): one record per armor (hide, leather,
 * studded leather) and DDB's root. 3 charges, 1d3 back at dawn (DDB's). A charge (no action) turns the
 * cape into insect wings for 1 hour: a 30-foot flying speed and hover (Pollinator Wings, an applied
 * effect in place of DDB's always-on fly speed).
 * Beekeeper's Commitment, while attuned to three items with that property: all charges return at
 * dawn (restore them by hand), and while the wings last, an insect or plant creature targeting you
 * with an attack or harmful spell must first make a DC 15 Wisdom save or pick a new target or lose
 * it (Enchanting Pollen).
 */
export default class PollinatorCarapace extends DDBEnricherData {

  static WINGS = "Pollinator Wings";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(PollinatorCarapace.WINGS, {
        activationType: "none",
        condition: "While wearing the armor: the cape becomes a pair of insect-like wings. With Beekeeper's Commitment the armor regains all its charges at dawn: restore them by hand",
        charges: "1",
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
      itemProperty("Enchanting Pollen", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "15" },
        activationType: "special",
        condition: "Beekeeper's Commitment (attuned to three items with it), while the wings last: an insect or plant creature targets you with an attack or a harmful spell. On a failure it must choose a new target or lose the attack or spell",
        range: specialRange("The insect or plant creature targeting you"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Pollinator Carapace: Wings",
        activityMatch: PollinatorCarapace.WINGS,
        changes: [
          helper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: "A flying speed of 30 feet, and you can hover." },
      },
    ];
  }

  // DDB's only effect grants the fly speed always; it lasts only while the wings do
  override get clearAutoEffects(): boolean {
    return true;
  }

}
