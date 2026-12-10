import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Sword of the Paruns (Guildmasters' Guide to Ravnica): a +1 longsword. Once on each of your turns
 * while holding it, right after you take the Attack, Dash or Dodge action, one creature within
 * 60 feet can use its reaction to make one weapon attack, move up to its speed, or take the Dodge
 * action's benefits, matching the action you took. One utility with a once-per-turn use; the
 * three options are in its condition.
 */
export default class SwordOfTheParuns extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Rally an Ally", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Immediately after you take the Attack (attacking with the sword), Dash or Dodge action: the creature can use its reaction to make one weapon attack, move up to its speed, or gain the Dodge action's benefits",
        addActivityConsume: true,
        noConsumeTargets: false,
        data: {
          range: { value: "60", units: "ft", special: "", override: true },
          target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: {} },
          duration: instantDuration(),
          uses: { spent: 0, max: "1", recovery: [{ period: "turnStart", type: "recoverAll" }] },
        },
      }),
    ];
  }

}
