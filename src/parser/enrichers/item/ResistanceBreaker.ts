import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Resistance Breaker (Exploring Eberron), every weapon record and DDB's ammunition-typed root. DDB's
 * 5 charges (1d4 + 1 at dawn) stand. Break Resistance spends one on a hit, applying Resistances
 * Broken to the creature until the end of your next turn: every damage type, and dnd5e's "all", is
 * subtracted from its resistances after its other effects have added theirs. DDB's root parsed a
 * self-targeted utility for it.
 */
export default class ResistanceBreaker extends WeaponProperties {

  static BREAK = "Break Resistance";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ResistanceBreaker.BREAK, {
        condition: "You hit a creature with this weapon",
        charges: "1",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: activityDuration({ units: "round", value: "1", special: "Until the end of your next turn" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Resistances Broken",
      activityMatch: ResistanceBreaker.BREAK,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: "sourceEnd",
        description: "All of this creature's Resistances to damage are negated.",
      },
      changes: [...DDBEnricherData.allDamageTypes(), "ALL"].map((type) => helper.subtractChange(type, 60, "system.traits.dr.value")),
    }];
  }

}
