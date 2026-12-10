import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Potion of Advantage (The Wild Beyond the Witchlight): drinking it gives Advantage on one ability
 * check, attack roll or saving throw of your choice within the next hour. An AC5e opt-in spent on
 * one roll; without AC5e, the roll modes for the hour until you delete the effect. DDB's modifiers
 * gave Advantage on every attack, check and save (and the parse targeted a touched creature).
 */
export default class PotionOfAdvantage extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const abilities = DICTIONARY.actor.abilities.map((ability) => ability.value);
    const description = "Advantage on one ability check, attack roll or saving throw of your choice within the hour.";
    return [
      {
        name: "Potion of Advantage",
        ac5eOnly: true,
        options: { transfer: false, durationSeconds: 3600, description },
        // opted into on one roll; once spent, AC5e deletes the effect
        ac5eChanges: ["attack", "check", "save"].map((roll) =>
          helper.ac5eChange("optin; once; name=Potion of Advantage", 20, `flags.automated-conditions-5e.${roll}.advantage`),
        ),
      },
      {
        name: "Potion of Advantage",
        ac5eNever: true,
        options: { transfer: false, durationSeconds: 3600, description: `${description} Delete the effect once you use it.` },
        changes: [
          helper.advantageAttackChange(),
          // per ability: the actor-level check and save modes do nothing on an actor with no stored rolls.ability
          ...abilities.map((ability) => helper.advantageAbilityCheckChange(ability)),
          ...abilities.map((ability) => helper.advantageAbilitySaveChange(ability)),
          helper.advantageDeathSaveChange(),
          helper.concentrationRollModeChange(helper.ADVANTAGE),
        ],
      },
    ];
  }

}
