import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Detect Thoughts, in the official dnd5e shapes of each printing. 2024: two ways to cast it, Probe
 * Deeper (the Wisdom save) and Sense Thoughts, each spending the slot. 2014: cast it to read
 * surface thoughts ("Cast") or to sense creatures ("Detect Presence"), each spending the slot, and
 * Probe Deeper is the free action while it lasts. A potion or item casting it so spends its charge
 * on the cast, and on any cast the 2024 printing offers.
 */
export default class DetectThoughts extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    if (!this.is2014) {
      return {
        name: "Probe Deeper",
      };
    }
    // the follow-up applies no spell effect (vision-5e's detection rides on the casts), and sorts
    // after Cast as on the official 2014 spell
    return {
      name: "Probe Deeper",
      noSpellslot: true,
      noConsumeTargets: true,
      noeffect: true,
      data: {
        sort: 200000,
        duration: activityDuration({ units: "inst", concentration: false }),
      },
    };
  }

  #cast(name: string, sort?: number): IDDBAdditionalActivity {
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
      build: {
        generateConsumption: true,
        // no activation of its own: it casts at the spell's (a potion's Bonus Action reaches it)
        generateTarget: true,
        generateRange: true,
        generateUtility: true,
      },
      ...(sort === undefined ? {} : { overrides: { data: { sort } } }),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [this.#cast("Cast", 100000), this.#cast("Detect Presence", 300000)];
    return [this.#cast("Sense Thoughts")];
  }

}
