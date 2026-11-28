import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spellguard Shield: while held, Advantage on saves against spells and other magical effects, and
 * spell attacks against you have Disadvantage. DDB's save modifier becomes the item's effect (midi
 * magic resistance, AC5e `isSpell || isMagical`); the spell attack half is text only on DDB, so it
 * is merged into that effect here. Neither half has a native dnd5e rule.
 */
export default class SpellguardShield extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        noCreate: true,
        options: {
          description: "Advantage on saving throws against spells and other magical effects; spell attacks against you have Disadvantage.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("isSpell", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(1, 20, "flags.midi-qol.grants.disadvantage.attack.msak"),
          DDBEnricherData.ChangeHelper.customChange(1, 20, "flags.midi-qol.grants.disadvantage.attack.rsak"),
        ],
      },
    ];
  }

}
