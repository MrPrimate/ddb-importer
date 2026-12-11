import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { activityRange, feetRange, specialDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Feywood Ivy (The Griffon's Saddlebag: Book Two): an action and the first command word sprout vines
 * over a held weapon or similar object (or call them back): it can't be disarmed from you unless you
 * are incapacitated, stows itself when not held, and is a spellcasting focus for you. Once per dawn a
 * bonus action lashes the vines at a Medium or smaller creature within 5 feet: DC 13 Dexterity save
 * or Grappled and Restrained for 1 minute, ending early if you move more than 5 feet away. The target
 * escapes with a DC 13 Strength or Dexterity check as an action, one check activity each (rebuilt, as the enricher's own
 * activities replace DDB's parsed ones).
 */
export default class FeywoodIvy extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Lashing Vines",
      activationType: "bonus",
      activationCondition: "While the vine-covered object is on your person, speak the second command word. The grapple ends early if you move more than 5 feet away from the target",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: feetRange("5"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A Medium or smaller creature you can see",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the grappled creature picks the ability, so each has its own check
    const escapes = [["str", "Strength"], ["dex", "Dexterity"]].map(([ability, label]) => {
      const escape = itemCheck(`Escape Check (${label})`, {
        ability,
        dc: "13",
        condition: "The grappled creature, on each of its turns: a Strength or Dexterity check, its choice, freeing itself on a success",
      });
      return {
        ...escape,
        build: { ...escape.build, rangeOverride: specialRange("The grappled creature") },
      };
    });
    return [
      itemFeature("Sprout the Vines", {
        activationType: "action",
        condition: "Hold the seed against a held weapon or similar object and speak the first command word: vines cover it (or, spoken again, return to the seed). While covered you can't be disarmed of it unless incapacitated, it stows itself in a vine sheath when not held, and it is a spellcasting focus for you",
        range: activityRange({ units: "touch", value: "" }),
        duration: specialDuration("Until you speak the command word again"),
      }),
      ...escapes,
    ];
  }

}
