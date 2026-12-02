import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, weaponRange } from "./_ItemActivities";

/**
 * Fate Cutter Shears (The Book of Many Things), a magic dagger: 1d6 force on a hit (DDB's). Sever
 * Threads, on a hit, for the shears' use per dawn: until the creature finishes a long rest, attack
 * rolls against it score a critical hit on a 19 or 20 (an effect on it: midi and AC5e grants of a
 * critical threshold; dnd5e's own threshold is the attacker's).
 */
export default class FateCutterShears extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Sever Threads", {
        condition: "When you hit a creature with the shears: cut its fate",
        charges: "1",
        targetCreature: true,
        // the creature hit, at the dagger's reach or throw
        range: weaponRange(this),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Sever Threads",
      activityMatch: "Sever Threads",
      midiChanges: [DDBEnricherData.ChangeHelper.overrideChange("19", 20, "flags.midi-qol.grants.criticalThreshold")],
      // every attacker benefits, so no origin filter (the Hexblade's Curse grant is the curser's only)
      ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("set=19", 20, "flags.automated-conditions-5e.grants.attack.criticalThreshold")],
      options: { transfer: false, durationSeconds: null, expiry: "longRest", description: "Your fate is cut: attack rolls against you score a critical hit on a 19 or 20 until you finish a long rest." },
    }];
  }

}
