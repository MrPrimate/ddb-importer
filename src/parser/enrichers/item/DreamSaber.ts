import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Dream Saber (The Griffon's Saddlebag: Book Two): a +1 weapon with an extra 1d4 psychic on every
 * hit (DDB's). When its damage would reduce a creature to 0 hit points, you can put it to sleep
 * instead: Unconscious for 10 minutes, or until it takes damage or is shaken awake, and immune to this
 * for 24 hours. You can also force a DC 15 Wisdom save to learn its surface thoughts and shape its
 * dreams.
 */
export default class DreamSaber extends WeaponProperties {

  static LULL = "Lull to Sleep";
  static DREAMS = "Read Dreams";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DreamSaber.LULL, {
        condition: "When damage you deal with the saber would reduce a creature to 0 hit points: it falls asleep instead of taking the damage. A creature put to sleep this way is immune to it for 24 hours",
        targetCreature: true,
        duration: { value: "10", units: "minute" },
        rangeSpecial: "The creature your damage would reduce to 0 hit points",
        effects: true,
      }),
      itemProperty(DreamSaber.DREAMS, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "15" },
        condition: "When you put a creature to sleep with the saber: on a failure you learn its surface thoughts and decide what it dreams while asleep",
        range: { value: null, units: "spec", special: "The creature put to sleep" },
        noeffect: true,
        data: { duration: activityDuration({ units: "minute", value: "10" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dream Saber: Magical Sleep",
        activityMatch: DreamSaber.LULL,
        statuses: ["Unconscious"],
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "Magically asleep for 10 minutes, or until the creature takes damage or someone uses an action to shake or slap it awake.",
        },
      },
    ];
  }

}
