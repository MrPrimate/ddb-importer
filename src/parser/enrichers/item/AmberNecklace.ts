import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Amber Necklace (Dr Dhrolin's Dictionary of Dinosaurs): +2 to any roll to resist or end the
 * Poisoned condition, not cumulative with other amber items. An AC5e opt-in on saves, or without
 * AC5e a disabled +2 to every save to enable for a qualifying one.
 */
export default class AmberNecklace extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Amber Necklace";
    const description = "+2 to any roll to resist or end the Poisoned condition. Not cumulative with other amber items.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange(`bonus=2; optin; name=${name}; description=A roll to resist or end the Poisoned condition`, 20, "flags.automated-conditions-5e.save.bonus")],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.unsignedAddChange("2", 20, `system.abilities.${ability.value}.save.roll.bonus`)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying save.` },
      },
    ];
  }

}
