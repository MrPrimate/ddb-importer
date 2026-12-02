import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Lash of Immolation (Bigby Presents: Glory of the Giants): a +1 whip dealing an extra 1d6 fire on
 * a hit (DDB's). A critical hit Restrains the target until the start of your next turn (Fiery
 * Bands). Invoking the rune, a reaction when you hit once per dawn (the item's use, kept spent
 * across a re-import), raises the extra fire damage to
 * 2d6: a damage activity for the second 1d6, in place of DDB's restricted attack.
 */
export default class LashOfImmolation extends DDBEnricherData {

  /** The parse gave the whip's attack the restraint's duration. */
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Fiery Bands", {
        condition: "You score a critical hit with the whip: the target is Restrained until the start of your next turn",
        range: { value: "10", units: "ft" },
        targetCreature: true,
        effects: true,
      }),
      itemProperty("Invoke the Rune", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "reaction",
        condition: "You hit with the whip: its extra fire damage becomes 2d6",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["fire"] })],
        range: { value: "10", units: "ft" },
        charges: "1",
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Lash of Immolation: Restrained",
      activityMatch: "Fiery Bands",
      statuses: ["Restrained"],
      options: { transfer: false, expiry: "sourceStart", description: "Restrained by fiery bands until the start of the whip wielder's next turn." },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const [id, activity] of Object.entries(activities)) {
          if (activity.name?.startsWith("Restriction: When you use your reaction")) delete activities[id];
        }
      },
    };
  }

}
