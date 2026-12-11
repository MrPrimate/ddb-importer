import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityDuration, durationPatch, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

const BUBBLE = "After chewing a piece for 1 minute, blow a bubble: the levitate effect needs no Concentration but ends, dropping you, if you pop it as an action or the bubble takes damage. Stick the Bubble moves it to another creature or object instead";

/**
 * Pack of LeviBubble Sugarbombs (The Griffon's Saddlebag: Book One): a pack of five pieces (uses 5).
 * Blowing a bubble from a chewed piece as a Magic action gives you levitate for 10 minutes without
 * Concentration (DDB's cast, a piece each). Stuck instead on a creature or loose object within 5 feet,
 * it levitates that target, which you don't control; an unwilling creature avoids it with a DC 13
 * Dexterity save (Stick the Bubble).
 */
export default class PackOfLevibubbleSugarbombs extends DDBEnricherData {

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
        range: feetRange("5"),
        duration: activityDuration({ units: "minute", value: "10" }),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5");
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Levitate", charges: 1 }]);
    setItemCastDetails(this.data, {
      Levitate: {
        activation: actionActivation(BUBBLE),
        range: { value: "", units: "self" },
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
        duration: durationPatch({ units: "minute", value: "10", special: "" }),
        ignoreProperties: ["concentration"],
      },
    });
  }
}
