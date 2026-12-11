import DDBEnricherData from "../data/DDBEnricherData";
import { activityCheck, activityRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Keytar (Obojima: Tales from the Tall Grass): as part of a minute-long performance you can try to
 * pick a lock you can see within 15 feet with a Charisma (Performance) check against its DC, needing
 * no other tools. After a failure you can't do so again for 24 hours. Pick a Lock is that check, made
 * by the performer, so the target is self with the lock in the condition (the parse had a utility with
 * a 15-foot area around you). dnd5e's check button ignores the target type: it rolls for the tokens
 * targeted when the card was made, else the selected ones, so the condition says to clear targets
 * first. The 24-hour wait is by hand.
 */
export default class Keytar extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
      name: "Pick a Lock",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "A performance on the keytar at a lock you can see within 15 feet; the DC is the lock's. After a failure, you can't try again for 24 hours. Clear your targets first: the check rolls for your targeted, else selected, token",
      overrideActivation: true,
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        check: activityCheck({ ability: "cha", associated: "prf" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
