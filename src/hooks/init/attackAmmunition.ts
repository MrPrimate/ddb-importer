/**
 * dnd5e offers and spends ammunition on every attack of an ammunition weapon. A "Restriction:" attack
 * that rolls only the extra damage (flagged `flags.ddbimporter.noAmmunition` by the parser) adds to the
 * shot the weapon's own attack fired, so its roll is set to use no ammunition and its dialog offers none.
 */
export function skipFlaggedAmmunition() {
  Hooks.on<"dnd5e.preRollAttackV2">("dnd5e.preRollAttackV2", (rollConfig, dialogConfig) => {
    dropAmmunition(rollConfig, dialogConfig);
  });
}

interface IAttackRollConfig {
  subject?: { flags?: { ddbimporter?: { noAmmunition?: boolean } } } | null;
  ammunition?: string | false;
  rolls?: { options?: { ammunition?: string } }[];
}

/** Clears the ammunition of a flagged attack's roll and dialog. */
export function dropAmmunition(rollConfig: unknown, dialogConfig: unknown): void {
  const config = rollConfig as IAttackRollConfig;
  if (!config.subject?.flags?.ddbimporter?.noAmmunition) return;
  config.ammunition = "";
  for (const roll of config.rolls ?? []) {
    if (roll.options) roll.options.ammunition = "";
  }
  foundry.utils.setProperty(dialogConfig as object, "options.ammunitionOptions", []);
}
