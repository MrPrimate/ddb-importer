import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Bow of Mind Thievery (The Griffon's Saddlebag: Book One): an extra 1d4 psychic on every hit
 * (DDB's damage on the attack, kept). Once per dawn (the text's use), a hit Humanoid makes a DC 15
 * Wisdom save (Mind Thievery) or is dominated as by dominate person for up to 1 minute, without
 * Concentration (Charmed, its commands by hand); while it is, a bonus action lets you see and hear
 * through it until the start of your next turn (See Through Its Eyes).
 */
export default class BowOfMindThievery extends WeaponProperties {

  static THIEVERY = "Mind Thievery";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const activities = [
      itemProperty(BowOfMindThievery.THIEVERY, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "15" },
        charges: "1",
        condition: "You hit a Humanoid with an arrow fired from the bow: on a failure it is subjected to dominate person as if you cast it, for up to 1 minute, without Concentration",
        range: { value: null, units: "spec", special: "The Humanoid you hit" },
        noeffect: false,
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
      itemFeature("See Through Its Eyes", {
        activationType: "bonus",
        condition: "While a creature is dominated by the bow: see through its eyes and hear what it hears, with its special senses, until the start of your next turn",
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
      }),
    ];
    // neither follows every hit; midi would otherwise roll the save on each one
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Bow of Mind Thievery: Dominated",
      activityMatch: BowOfMindThievery.THIEVERY,
      statuses: ["Charmed"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Dominated as by the dominate person spell, cast by the bow's wielder, for up to 1 minute (no Concentration).",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
