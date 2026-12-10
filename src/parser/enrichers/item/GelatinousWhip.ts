import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Gelatinous Whip (The Griffon's Saddlebag: Book Two): a magic whip that adds 10 feet to your reach
 * instead of 5 (a reach of 15 feet). A target it hits is marked with acidic residue (an effect riding
 * the attack): at the start of your next turn a marked target takes 1d4 acid damage (its own damage
 * activity, in place of DDB's "Restriction:" attack) and the residue disappears.
 */
export default class GelatinousWhip extends WeaponProperties {

  static RESIDUE = "Acidic Residue";

  // WeaponProperties keeps effects off the attack; this one's mark is the point of the hit
  override get activity(): IDDBActivityData {
    return { noeffect: false };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(GelatinousWhip.RESIDUE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["acid"] })],
        condition: "At the start of each of your turns: each target marked with acidic residue takes the damage, and the residue disappears",
        targetCount: "",
        range: { value: null, units: "spec", special: "Each creature marked with acidic residue" },
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Gelatinous Whip: Acidic Residue",
        activityTypesMatch: ["attack"],
        options: {
          transfer: false,
          // held to the end of the wielder's next turn, so the mark is still there for the start-of-turn damage
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "Marked with acidic residue: takes 1d4 acid damage at the start of the whip wielder's next turn, and the residue disappears (remove this effect after that damage).",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.range.reach", 15);
      },
    };
  }

}
