import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, removeItemCasts, removeItemSpellListEntries, setItemCastDetails } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { activityDuration, activityRoll, bonusActivation, specialRange } from "../data/ActivityShapes";

/**
 * Longspike (Heliana's Guide to Monster Hunting: Part 2), every record. DDB's +2 magic bonus (Very
 * Rare) stands; its reach modifier is Hyphal Stretch, squeezing the blade for 5 feet more reach until
 * the end of your turn (described). The Optional Attunement properties are hidden until attuned:
 * Hyphal Grasp primes the blade as a bonus action, and the next hit within a minute forces a DC 13
 * (Very Rare 16) Strength save or Restrained for 1 minute; Very Rare's Hyphal Parasite is DDB's
 * fungal infection cast, a bonus action after a hit without Concentration. Hyphal Strain is the d6
 * rolled after each. DDB's unsuffixed record reads as Uncommon, so it does not cast.
 */
export default class Longspike extends WeaponProperties {

  static GRASP = "Hyphal Grasp";

  get veryRare(): boolean {
    return rarityAtLeast(this.recordName, "very rare", "uncommon");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dc = rarityValue(this.recordName, { uncommon: "13", "very rare": "16" });
    const strain = itemFeature("Hyphal Strain", {
      condition: "After you activate an Optional Attunement property: on a 1 or 2, that property can't be activated again until the next dawn",
      roll: activityRoll({ formula: "1d6", name: "Strain" }),
    });
    const grasp = itemProperty(Longspike.GRASP, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["str"], dc: dc },
      activationType: "bonus",
      condition: "Speak the command word while holding the weapon: the next creature you hit with it within 1 minute makes the save. It repeats the save as an action, ending the effect on a success",
      range: specialRange("The next creature you hit"),
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    });
    for (const activity of [strain, grasp]) {
      foundry.utils.setProperty(activity, "overrides.data.visibility.requireAttunement", true);
    }
    return [
      itemFeature("Hyphal Stretch", {
        condition: "On your turn, squeeze the longspike (no action required): your melee attacks with it have 5 feet more reach until the end of your turn",
      }),
      grasp,
      strain,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Restrained",
      activityMatch: Longspike.GRASP,
      statuses: ["Restrained"],
      options: { transfer: false, durationSeconds: 60, expiry: null, description: "Restrained by magical hyphae. Repeat the Strength saving throw as an action, ending the effect on a success." },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        if (!this.veryRare) {
          removeItemCasts(enricher.data, ["Fungal Infection"]);
          removeItemSpellListEntries(enricher, ["Fungal Infection"]);
          return;
        }
        setItemCastDetails(enricher.data, {
          "Fungal Infection": {
            activation: bonusActivation("Hyphal Parasite: when you hit a creature with this weapon"),
            ignoreProperties: ["concentration"],
          },
        });
        for (const activity of Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
          if (activity.type === "cast") foundry.utils.setProperty(activity, "visibility.requireAttunement", true);
        }
      },
    };
  }

}
