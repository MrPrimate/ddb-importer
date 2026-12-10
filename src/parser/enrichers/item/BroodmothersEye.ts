import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Broodmother's Eye (Heliana's Guide to Monster Hunting: Part 1): socketed, Intense Stare fixes on a
 * humanoid within 60 feet that isn't hostile, and for a minute you have Advantage on Persuasion and
 * Intimidation checks to interact with it (an AC5e opt-in on you, or plain Advantage without AC5e).
 * DDB's dawn use stands; its parse gave the minute no length and placed a 60-foot area.
 */
export default class BroodmothersEye extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Intense Stare",
      activationType: "special",
      activationCondition: "No action required: a humanoid you can see within 60 feet of you that isn't hostile towards you. Afterwards it realizes you used magic on it",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    };
  }

  // the Advantage is only for checks with the stared-at creature: an AC5e opt-in, or plain Advantage
  // on both skills for the minute without AC5e
  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on Charisma (Persuasion and Intimidation) checks made to interact with the stared-at creature.";
    return [
      {
        name: "Intense Stare",
        ac5eOnly: true,
        options: { transfer: false, description },
        ac5eChanges: [
          helper.ac5eChange("optin; skill.per || skill.itm; name=Intense Stare; description=A check made to interact with the stared-at creature", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
      },
      {
        name: "Intense Stare",
        ac5eNever: true,
        options: { transfer: false, description },
        changes: ["per", "itm"].map((skill) => helper.rollModeChange(`system.skills.${skill}.roll.mode`, helper.ADVANTAGE)),
      },
    ];
  }

}
