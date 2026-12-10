import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Trampling Crossbow (The Griffon's Saddlebag: Book Two), a magic heavy crossbow. When you roll a 20
 * on an attack with it, the bolt becomes a spectral stampede after it hits: the target and up to 2
 * other creatures of your choice you can see within 15 feet of it make a DC 13 Strength save, taking
 * 1d8 bludgeoning and, if Large or smaller, being pushed 10 feet away from you on a failure, or half
 * on a success (Spectral Stampede, DDB's save). The damage is doubled against objects and structures
 * (by hand).
 */
export default class TramplingCrossbow extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Spectral Stampede";
          foundry.utils.setProperty(activity, "activation", { type: "special", value: null, condition: "You roll a 20 on an attack roll with the crossbow and hit: a Large or smaller creature that fails is pushed 10 feet away from you. The damage is doubled against objects and structures", override: true });
          foundry.utils.setProperty(activity, "range", { value: null, units: "spec", special: "The target hit and up to 2 other targets you can see within 15 feet of it", override: true });
          foundry.utils.setProperty(activity, "target.override", true);
          foundry.utils.setProperty(activity, "target.affects", { type: "creatureOrObject", count: "3", choice: false, special: "" });
          foundry.utils.setProperty(activity, "duration", instantDuration());
          foundry.utils.setProperty(activity, "damage.critical.allow", false);
          // midi would otherwise run the stampede after every hit, not only on a 20
          foundry.utils.setProperty(activity, "midiProperties", { ...activity.midiProperties, otherActivityCompatible: false });
        }
      },
    };
  }

}
