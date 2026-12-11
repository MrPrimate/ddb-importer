import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRoll, specialDuration } from "../data/ActivityShapes";

/**
 * Shadow Sibling (Exploring Eberron), a daelkyr symbiont. Shadow Shroud, a Bonus Action, wraps you in
 * an ectoplasmic shadow until you use it again: Advantage on Dexterity (Stealth) checks (a skill roll
 * mode while the effect is on, as the text's "to Hide" is the skill's main use) and Disadvantage on
 * Perception checks to see you (described). Shadow Shield, a reaction when you are hit, spends one of
 * your Hit Dice (the smallest or the largest, one activity each) and rolls it: the result adds to
 * your AC until the end of your next turn, including against the triggering attack (the effect
 * describes the bonus, set by hand).
 */
export default class ShadowSibling extends DDBEnricherData {

  static SHROUD = "Shadow Shroud";

  static SHIELD = "Shadow Shield";

  static shield(size: "Smallest" | "Largest"): IDDBAdditionalActivity {
    const shield = itemFeature(`${ShadowSibling.SHIELD} (${size} Hit Die)`, {
      activationType: "reaction",
      condition: "You are hit by an attack: roll the Hit Die and add the result to your AC, including against the triggering attack",
      duration: activityDuration({ units: "turn", value: "1", special: "Until the end of your next turn" }),
      roll: activityRoll({ formula: "@consumed.hd", name: "AC Bonus" }),
      effects: true,
    });
    foundry.utils.setProperty(shield, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(shield, "build.generateConsumption", true);
    foundry.utils.setProperty(shield, "build.consumptionOverride", {
      targets: [{ type: "hitDice", target: size.toLowerCase(), value: "1", scaling: { mode: "", formula: "" } }],
      scaling: { allowed: false, max: "" },
    });
    return shield;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ShadowSibling.SHROUD,
      activationType: "bonus",
      activationCondition: "Exude the ectoplasmic shadow; use it again to retract it",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you retract the shadow as a Bonus Action"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [ShadowSibling.shield("Smallest"), ShadowSibling.shield("Largest")];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: ShadowSibling.SHROUD,
        activityMatch: ShadowSibling.SHROUD,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Wisdom (Perception) checks made to see you have Disadvantage, and you have Advantage on Dexterity (Stealth) checks made to Hide.",
        },
        changes: [helper.rollModeChange("system.skills.ste.roll.mode", helper.ADVANTAGE)],
      },
      {
        name: ShadowSibling.SHIELD,
        activitiesMatch: [`${ShadowSibling.SHIELD} (Smallest Hit Die)`, `${ShadowSibling.SHIELD} (Largest Hit Die)`],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "turnEnd",
          description: "Add the rolled Hit Die to your AC until the end of your next turn.",
        },
      },
    ];
  }

}
