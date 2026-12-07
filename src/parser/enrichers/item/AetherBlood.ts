import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowDrug from "./_GrimHollowDrug";

/**
 * Aether Blood (Grim Hollow Campaign Guide): for 1 minute your spell save DCs rise by 1 and a spell
 * cast with a slot counts as one level higher (left to the caster: pick the higher slot). Addiction:
 * Disadvantage on Strength and Constitution checks and saves, and attack rolls against you have
 * Advantage. Another vial while addicted calls for a DC 10 Charisma save or your Speed drops by 20
 * feet for 1 minute.
 */
export default class AetherBlood extends GrimHollowDrug {

  get doseEffect(): IDDBEffectHint {
    return {
      changes: [DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.bonuses.spell.dc")],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Add 1 to the saving throw DCs of your spells. Whenever your spell could be cast using a higher-level spell slot, its effective level increases by 1.",
      },
    };
  }

  get addictionEffect(): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    return {
      changes: ["str", "con"].flatMap((ability) => [
        helper.disadvantageAbilityCheckChange(ability),
        helper.disadvantageAbilitySaveChange(ability),
      ]),
      ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      midiChanges: [helper.signedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
      options: {
        description: "Disadvantage on Strength and Constitution ability checks and saving throws, and attack rolls against you have Advantage. Consuming another vial negates this until you finish a Long Rest.",
      },
    };
  }

  override get cravingEffect(): IDDBEffectHint {
    return {
      name: "Aether Blood: Lethargic",
      changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-20")],
      options: { transfer: false, durationSeconds: 60, description: "Your Speed is reduced by 20 feet." },
    };
  }

}
