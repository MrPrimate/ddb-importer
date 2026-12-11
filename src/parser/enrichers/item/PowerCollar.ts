import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { bonusActivation, feetRange, permanentDuration, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Power Collar (The Griffon's Saddlebag: Book Two): an action puts it on a willing Medium or smaller
 * creature, and for a friendly beast companion or familiar the command word bonds you (Bond, DDB's
 * utility reworked). The bonded creature's hit point maximum rises by your character level while it
 * wears the collar (by hand: the bonus is your level, not the creature's). A bonus action while you
 * can see it within 30 feet gives it the Enlarge option of enlarge/reduce without concentration, or
 * it can use its reaction to gain it when you drop to 0 hit points within 30 feet (the cast). Then
 * not again until 2 days have passed: one use of the cast's own, restored by hand.
 */
export default class PowerCollar extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Bond",
      activationType: "action",
      activationCondition: "Place the collar on a willing Medium or smaller creature. For a friendly beast companion or a familiar, speak the command word to bond with it until the collar is removed: its hit point maximum increases by your character level (by hand). A transformed creature can't bond",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: touchRange(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A willing Medium or smaller creature",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: permanentDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemCast("Enlarge/Reduce")];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Enlarge/Reduce": {
        activation: bonusActivation("Speak the command word while you can see the bonded creature within 30 feet: it gains the Enlarge option only. Alternatively, when you drop to 0 hit points with it within 30 feet, it can use its reaction to gain the effect"),
        range: feetRange("30"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature bonded to the collar",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          prompt: false,
        }),
        ignoreProperties: ["concentration"],
      },
    });
    // can't be used again until 2 days have passed, a period dnd5e lacks
    setItemCastManualUse(this.data, ["Enlarge/Reduce"]);
  }

}
