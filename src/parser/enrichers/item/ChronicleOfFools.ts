import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Chronicle of Fools (Humblewood Tales): an action grants you or a creature that can hear you
 * Advantage on an ability check, adding double its Proficiency Bonus unless it already has Expertise
 * (described). The curse is described.
 */
export default class ChronicleOfFools extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Consult the Stories",
      activationType: "action",
      activationCondition: "You or a creature that can hear you",
      overrideActivation: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "You or a creature that can hear you", override: true },
        duration: specialDuration("Until the creature makes the ability check"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Chronicle of Fools",
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilityCheckRollModeChange(ability.value, helper.ADVANTAGE)),
        daeSpecialDurations: ["isCheck", "isSkill"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on your next ability check, adding double your Proficiency Bonus to it unless you already have Expertise in the skill. Remove this effect after the check.",
        },
      },
    ];
  }

}
