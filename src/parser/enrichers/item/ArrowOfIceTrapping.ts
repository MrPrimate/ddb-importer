import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Arrow of Ice-Trapping (Northlands Worldbook). The extra 1d6 Cold on a hit is the arrow's own damage,
 * added to its launcher's. A creature that takes damage from it makes a DC 15 Strength save or is
 * Restrained by bands of ice, repeating the save at the end of each of its turns; while Restrained it
 * takes 1d6 Cold at the start of each of its turns (Ice Bands). It, or a creature within reach, can
 * take an action for a DC 15 Strength (Athletics) check to free it (Break the Ice, in place of the
 * parse's unset Escape Check).
 */
export default class ArrowOfIceTrapping extends DDBEnricherData {

  static TRAP = "Ice-Trapping";

  static BANDS = "Ice Bands";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemProperty(ArrowOfIceTrapping.TRAP, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "15" },
        condition: "A creature takes damage from the arrow: Restrained on a failed save, repeating the save at the end of each of its turns",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: instant,
      }),
      itemProperty(ArrowOfIceTrapping.BANDS, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "At the start of each of the trapped creature's turns while it is Restrained by the ice",
        range: { value: null, units: "spec", special: "The trapped creature" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "cold" })],
        data: instant,
      }),
      itemCheck("Break the Ice", {
        ability: "str",
        skill: "ath",
        dc: "15",
        condition: "The trapped creature, or a creature within reach of it, frees it on a success",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ice-Trapping: Restrained",
      activityMatch: ArrowOfIceTrapping.TRAP,
      statuses: ["Restrained"],
      options: {
        transfer: false,
        durationSeconds: null,
        description: "Trapped in bands of ice: it repeats the Strength save at the end of each of its turns, takes 1d6 Cold damage at the start of each of its turns, and is freed by a DC 15 Strength (Athletics) check made as an action by it or a creature within its reach.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: () => {
        // the arrow's 1d6 Cold is ammunition damage, added to the launcher's when fired
        foundry.utils.setProperty(this.data, "system.damage", {
          replace: false,
          base: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "cold" }),
        });
      },
    };
  }

}
