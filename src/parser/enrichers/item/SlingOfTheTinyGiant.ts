import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Sling of the Tiny Giant (The Griffon's Saddlebag: Book One): a +1 sling whose ranged hits deal an extra
 * 1d4 Force damage per size the target is larger than you, up to 3d4 (One, Two and Three Sizes Larger,
 * in place of DDB's three Restriction attacks). On a 20 the target makes a DC 15 Strength save, with
 * Disadvantage if Large or larger, or is pushed up to 10 feet and knocked Prone (Bowl Over, DDB's save
 * with its Prone effect for the failure).
 */
export default class SlingOfTheTinyGiant extends WeaponProperties {

  static BOWL = "Bowl Over";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    // short distinct names: activity ids come from the name's word prefixes
    const sizes = ["One Size", "Two Sizes", "Three Sizes"];
    return [
      ...sizes.map((label, index) => weaponStrike(`${label} Larger`, {
        parts: [DDBEnricherData.basicDamagePart({ number: index + 1, denomination: 4, type: "force" })],
        condition: `A ranged attack with the sling against a creature ${label.toLowerCase()} larger than you${index === 2 ? " or more" : ""}`,
        requireMagic: true,
      })),
      offMidiHitPath(itemProperty(SlingOfTheTinyGiant.BOWL, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on the d20 for an attack roll with the sling. A Large or larger target has Disadvantage on the save. On a failure it is pushed up to 10 feet away from you; apply Prone only on a failure",
        save: { ability: ["str"], formula: "15" },
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: instantDuration() },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Sling of the Tiny Giant: Prone",
      activityMatch: SlingOfTheTinyGiant.BOWL,
      statuses: ["Prone"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Knocked Prone by the sling's shot.",
      },
    }];
  }

}
