import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemUses, setItemCastCharges, setItemCastDetails,
} from "./_ItemActivities";

const BUBBLE = "After chewing a piece for 1 minute, blow a bubble: the levitate effect needs no Concentration but ends, dropping you, if you pop it as an action or the bubble takes damage. Stick the Bubble moves it to another creature or object instead";

/**
 * Pack of LeviBubble Sugarbombs (The Griffon's Saddlebag: Book One): a pack of five pieces (uses 5).
 * Blowing a bubble from a chewed piece as a Magic action gives you levitate for 10 minutes without
 * Concentration (DDB's cast, a piece each). Stuck instead on a creature or loose object within 5 feet,
 * it levitates that target, which you don't control; an unwilling creature avoids it with a DC 13
 * Dexterity save (Stick the Bubble).
 */
export default class PackOfLevibubbleSugarbombs extends DDBEnricherData {

  static CASTS = [{ spell: "Levitate", charges: 1, condition: BUBBLE }];

  override get activity(): IDDBActivityData {
    return {
      name: "Stick the Bubble",
      activationType: "action",
      activationCondition: "As part of blowing the bubble, stick it on another creature or a loose object: it levitates instead of you, for up to 10 minutes, and you have no control over it. Only an unwilling creature makes the save; for a willing creature or an object, skip it",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creatureOrObject",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "10", units: "minute", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(PackOfLevibubbleSugarbombs.CASTS);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5");
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Levitate", charges: 1 }]);
    setItemCastDetails(this.data, {
      Levitate: {
        activation: { type: "action", value: 1, condition: BUBBLE },
        range: { value: "", units: "self" },
        target: { affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
        duration: { value: "10", units: "minute", special: "" },
        ignoreProperties: ["concentration"],
      },
    });
    dropCastFallbacks(this, ["Levitate"]);
  }

}
