import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A staff whose +N also applies to the wielder's spell attack rolls and spell save DCs ("Staves that
 * have a +1 (or greater) magic item bonus apply that bonus to your spell attack rolls and spell save
 * DCs. They do not apply that bonus to your spells' damage."), as a transfer effect: dnd5e applies a
 * weapon's magical bonus to its own attacks only.
 */
export function staffSpellBonusEffect(name: string, bonus: number): IDDBEffectHint {
  const helper = DDBEnricherData.ChangeHelper;
  return {
    name: `${name}: Spellcasting Bonus`,
    options: {
      transfer: true,
      durationSeconds: null,
      expiry: null,
      description: `+${bonus} to spell attack rolls and spell save DCs while you wield the staff.`,
    },
    changes: [
      helper.signedAddChange(`${bonus}`, 20, "system.rolls.attack.msak.bonus"),
      helper.signedAddChange(`${bonus}`, 20, "system.rolls.attack.rsak.bonus"),
      helper.signedAddChange(`${bonus}`, 20, "system.bonuses.spell.dc"),
    ],
  };
}
