import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Killskull Longbow of Dread (The Griffon's Saddlebag: Book One): up to 4 charges (DDB's pool), one
 * gained each time it reduces a Small or larger creature to 0 Hit Points (Etch a Line). On a ranged
 * hit a charge adds 1d8 Psychic damage (Dread Shot) and a DC 15 Wisdom save (Dread): Frightened for 1
 * minute, repeating the save at the end of each of its turns.
 */
export default class KillskullLongbowOfDread extends WeaponProperties {

  static DREAD = "Dread";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Dread Shot", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "psychic" })],
        condition: "Hit a creature with a ranged attack roll using the bow and expend 1 charge: it also makes the Dread save",
        charges: 1,
        requireMagic: true,
      }),
      offMidiHitPath(itemProperty(KillskullLongbowOfDread.DREAD, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "A creature hit by Dread Shot. It repeats the save at the end of each of its turns, ending the effect on a success",
        save: { ability: ["wis"], formula: "15" },
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      })),
      offMidiHitPath(itemFeature("Etch a Line", {
        condition: "You reduce a Small or larger creature to 0 Hit Points with the bow: it gains 1 charge, up to 4",
        charges: "-1",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Killskull Longbow: Frightened",
      activityMatch: KillskullLongbowOfDread.DREAD,
      statuses: ["Frightened"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Frightened for 1 minute. Repeat the DC 15 Wisdom save at the end of each of your turns, ending the effect on a success.",
      },
    }];
  }

}
