import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  castFallbacks, dropCastFallbacks, itemProperty, offMidiHitPath, setItemCastDetails, weaponStrike,
} from "./_ItemActivities";

/**
 * Nightstalker's Kanabo (The Griffon's Saddlebag: Book One): a +1 greatclub. Hits against an Unconscious
 * creature deal an extra 2d8 Psychic damage (Strike the Sleeper), and a 20 on the d20 forces a DC 16
 * Constitution save or Unconscious until the end of your next turn (Slumber), which creatures that don't
 * sleep or are immune to Exhaustion pass. 3 charges, 1d3 back at dusk (DDB's): a Bonus Action and a
 * charge cast invisibility on yourself or sleep.
 */
export default class NightstalkersKanabo extends WeaponProperties {

  static SLUMBER = "Slumber";

  static CASTS = [
    { spell: "Invisibility", charges: 1, activationType: "bonus" as TActivationCost, condition: "Targeting only yourself" },
    { spell: "Sleep", charges: 1, activationType: "bonus" as TActivationCost },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Strike the Sleeper", {
        parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "psychic" })],
        condition: "You hit a creature that has the Unconscious condition",
        requireMagic: true,
      }),
      offMidiHitPath(itemProperty(NightstalkersKanabo.SLUMBER, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on the d20 for an attack roll with the weapon. Creatures that don't sleep, such as elves, or are immune to Exhaustion succeed automatically",
        save: { ability: ["con"], formula: "16" },
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: { value: "1", units: "round", special: "", override: true } },
      })),
      ...castFallbacks(NightstalkersKanabo.CASTS).map(offMidiHitPath),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Nightstalker's Kanabo: Unconscious",
      activityMatch: NightstalkersKanabo.SLUMBER,
      statuses: ["Unconscious"],
      // creatures immune to Exhaustion succeed automatically; elves and other sleepless creatures stay by hand
      data: {
        system: {
          conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "exhaustion" } }),
        },
      },
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "sourceEnd",
        description: "Magically asleep until the end of the wielder's next turn. It ends if you take damage or someone takes an action to shake you awake.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Invisibility: {
        activation: { type: "bonus", value: 1, condition: "Targeting only yourself" },
        range: { value: "", units: "self" },
        target: { affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
      },
      Sleep: { activation: { type: "bonus", value: 1, condition: "" } },
    });
    dropCastFallbacks(this, NightstalkersKanabo.CASTS.map((cast) => cast.spell));
  }

}
