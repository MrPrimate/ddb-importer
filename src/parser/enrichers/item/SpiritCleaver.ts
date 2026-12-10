import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { durationPatch, instantDuration } from "../data/ActivityShapes";

/**
 * Spirit Cleaver (The Griffon's Saddlebag: Book Two), a +3 dagger dealing slashing damage (DDB's), for
 * a rogue. Once per dawn (DDB's use) an action casts etherealness for 1 minute: from the Ethereal Plane
 * you attack creatures you can see on your origin plane with Advantage, and the spell ends when you do.
 * A creature left with 75 hit points or fewer by your Sneak Attack this way, other than a construct or
 * undead, makes a DC 17 Constitution save or dies (Sever Spirit).
 */
export default class SpiritCleaver extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Sever Spirit";
          foundry.utils.setProperty(activity, "activation", { type: "special", value: null, condition: "From the Ethereal Plane, your Sneak Attack leaves a creature on your origin plane with 75 hit points or fewer (not a construct or undead): it dies on a failure", override: true });
          foundry.utils.setProperty(activity, "range", { value: null, units: "spec", special: "The creature hit", override: true });
          foundry.utils.setProperty(activity, "target.override", true);
          foundry.utils.setProperty(activity, "target.affects", { type: "creature", count: "1", choice: false, special: "" });
          foundry.utils.setProperty(activity, "duration", instantDuration());
        }
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Etherealness: {
        activation: { type: "action", value: 1, condition: "While holding the dagger. From the Ethereal Plane you can attack creatures you can see on your origin plane with the dagger, with Advantage; the spell ends when you do" },
        duration: durationPatch({ units: "minute", value: "1", special: "" }),
      },
    });
  }

}
