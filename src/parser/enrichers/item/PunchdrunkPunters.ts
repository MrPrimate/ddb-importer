import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Punchdrunk Punters (The Pugilist Class; the Brass Knuckles, Hand Claws and Punch Knife records by
 * NAME_HINTS): DDB's +1. Each time the weapon deals damage the creature gains a Toxin Point for 1 hour
 * (up to 10): the attack applies a marker effect, the count kept by hand. Release Toxins, a Magic
 * action, deals 1d8 poison per Toxin Point to a creature you can see (the points picked by scaling, up
 * to 10) and clears them; DDB's parse made it a "Restriction:" attack, removed.
 */
export default class PunchdrunkPunters extends DDBEnricherData {

  static RELEASE = "Release Toxins";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const release = itemProperty(PunchdrunkPunters.RELEASE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      activationType: "action",
      condition: "Magic action: a creature you can see takes the damage for each of its Toxin Points (pick the number by scaling), then loses them all",
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["poison"] })],
      range: { value: null, units: "spec", special: "A creature you can see" },
      noeffect: true,
      data: { duration: instantDuration() },
    });
    // nothing is spent: scaling only counts the Toxin Points
    foundry.utils.setProperty(release, "overrides.data.consumption", { targets: [], scaling: { allowed: true, max: "10" } });
    return [release];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Punchdrunk Punters: Toxin Points",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.ATTACK],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Each time the Punchdrunk Punters deal damage to you, you gain one Toxin Point for 1 hour, to a maximum of 10. Note the count in this effect's name. A Magic action of the wielder deals 1d8 poison damage per Toxin Point, then they are all lost.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => renameRestrictedAttacks(enricher.data, () => null),
    };
  }

}
