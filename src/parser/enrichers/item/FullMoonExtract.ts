import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowDrug from "./_GrimHollowDrug";

/**
 * Full Moon Extract (Grim Hollow Campaign Guide): for 1 hour your Strength becomes 19 unless it is
 * higher, with Advantage on Strength checks and saves. Addiction: Disadvantage on Dexterity checks
 * and saves, and attack rolls against you have Advantage. Another dose while addicted calls for a
 * DC 10 Charisma save or 1 minute of violent urges: no Bonus Actions or Reactions, and each turn you
 * must close on and attack the nearest creature.
 */
export default class FullMoonExtract extends GrimHollowDrug {

  get doseEffect(): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    return {
      changes: [
        helper.upgradeChange("19", 20, "system.abilities.str.value"),
        helper.advantageAbilityCheckChange("str"),
        helper.advantageAbilitySaveChange("str"),
      ],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "Your Strength score is 19 (unless it was already higher), and you have Advantage on Strength ability checks and saving throws.",
      },
    };
  }

  get addictionEffect(): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    return {
      changes: [helper.disadvantageAbilityCheckChange("dex"), helper.disadvantageAbilitySaveChange("dex")],
      ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      midiChanges: [helper.signedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
      options: {
        description: "Disadvantage on Dexterity ability checks and saving throws, and attack rolls against you have Advantage. Consuming another dose negates this until you finish a Long Rest.",
      },
    };
  }

  override get cravingEffect(): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    return {
      name: "Full Moon Extract: Violent Urges",
      midiChanges: [helper.midiNoReactionsChange()],
      ac5eChanges: [
        helper.ac5eChange("['bonus', 'reaction'].includes(activity.activation.type); description=No Bonus Actions or Reactions", 20, "flags.automated-conditions-5e.use.fail"),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "You can't take Bonus Actions or Reactions. At the start of each of your turns, the nearest creature you can see or hear is your enemy: move as close to it as possible and take the Attack action against it, using the Dash action if your movement doesn't bring you within reach.",
      },
    };
  }

}
