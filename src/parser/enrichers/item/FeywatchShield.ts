import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Feywatch Shield (The Griffon's Saddlebag: Book Two): while holding it, +5 to ability checks made to
 * identify or perceive illusions and to saving throws against being charmed. Both are AC5e opt-ins;
 * without AC5e, disabled effects to enable for a qualifying roll.
 */
export default class FeywatchShield extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // per-ability keys: a change to the actor-wide rolls.ability data can be lost on actors without it stored
    const abilities = DICTIONARY.actor.abilities.map((ability) => ability.value);
    const checks = "+5 bonus to ability checks made to identify or perceive illusions.";
    const saves = "+5 bonus to saving throws against becoming charmed.";
    return [
      {
        name: "Feywatch Shield: Fey Sight",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("bonus=5; optin; name=Feywatch Shield; description=Check to identify or perceive an illusion", 20, "flags.automated-conditions-5e.check.bonus"),
          helper.ac5eChange("bonus=5; optin; name=Feywatch Shield; description=Saving throw against becoming charmed", 20, "flags.automated-conditions-5e.save.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: `${checks} ${saves}` },
      },
      {
        name: "Feywatch Shield: Illusions",
        ac5eNever: true,
        changes: abilities.map((ability) => helper.unsignedAddChange("5", 20, `system.abilities.${ability}.check.roll.bonus`)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${checks} Enable this effect for a check to identify or perceive an illusion.` },
      },
      {
        name: "Feywatch Shield: Charm Ward",
        ac5eNever: true,
        changes: abilities.map((ability) => helper.unsignedAddChange("5", 20, `system.abilities.${ability}.save.roll.bonus`)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${saves} Enable this effect for a save against becoming charmed.` },
      },
    ];
  }

}
