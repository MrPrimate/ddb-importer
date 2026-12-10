import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemCheck, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

const CRUSH = () => [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "2", type: "bludgeoning" })];

/**
 * Kraken's Whip (The Griffon's Saddlebag: Book One): a Magic action forces a Large or smaller creature
 * within 10 feet to make a DC 13 Strength or Dexterity save (its choice): on a failure it is Grappled
 * and takes 1d4 + 2 Bludgeoning damage (Kraken's Grasp), and again at the end of each of its turns
 * (Crushing Grasp). It escapes with a DC 13 Strength (Athletics) check (Escape the Grasp). These replace
 * DDB's save, escape check and restricted attack.
 */
export default class KrakensWhip extends WeaponProperties {

  static GRASP = "Kraken's Grasp";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const escape = itemCheck("Escape the Grasp", {
      ability: "str",
      skill: "ath",
      dc: "13",
      condition: "The grappled creature or a creature within 5 feet of it takes an action: it is freed on a success",
    });
    // the grappled creature's own check, not one at the whip's reach
    foundry.utils.setProperty(escape, "overrides.data.range", { value: "5", long: null, units: "ft", special: "The grappled creature, or a creature within 5 feet of it", override: true });
    return [
      offMidiHitPath(itemProperty(KrakensWhip.GRASP, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "A Large or smaller creature you can see within 10 feet. While it is grappled you can't attack with the whip, you can end the grapple at any time, and moving more than 10 feet away drags it with you (each foot costs 1 extra foot unless it is Tiny or two sizes smaller)",
        save: { ability: ["str", "dex"], formula: "13" },
        damageParts: CRUSH(),
        range: { value: "10", units: "ft" },
        data: { duration: { value: "", units: "spec", special: "Until the grapple ends", override: true } },
      })),
      offMidiHitPath(itemProperty("Crushing Grasp", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "At the end of each of the grappled creature's turns",
        damageParts: CRUSH(),
        range: { value: null, units: "spec", special: "The grappled creature" },
        data: { duration: instantDuration() },
      })),
      offMidiHitPath(escape),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Kraken's Whip: Grappled",
      activityMatch: KrakensWhip.GRASP,
      statuses: ["Grappled"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Grappled by the whip: 1d4 + 2 Bludgeoning damage at the end of each of your turns. A DC 13 Strength (Athletics) check frees you.",
      },
    }];
  }

}
