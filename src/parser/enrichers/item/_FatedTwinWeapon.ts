import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemFeature, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Ardor and Zeal, twin artifact weapons in two printings: the Player Pack (150, 2014 rules) and the
 * Campaign Guide (208, 2024 rules), told apart by `is2014`. The +3, the extra damage and the condition
 * immunities are DDB's. A bonus action releases the weapon to hover, and while it hovers a bonus
 * action sends it up to 50 feet to make one attack (a copy of the weapon's attack on a bonus action)
 * or back to your hand. Its save spells are at DC 18, each spell once per dawn on its own use; a Cast utility per
 * spell stands in when the spell is not in the compendium. Each twin can be damaged only by the other
 * (AC 21, 300 hit points), which stays in the description.
 */
export default abstract class FatedTwinWeapon extends DDBEnricherData {

  /** The spells of the twins that call for a saving throw, the only ones the item's DC applies to. */
  static SAVE_SPELLS = ["Bane", "Banishment", "Bestow Curse", "Incendiary Cloud", "Earthquake"];

  /** The spells whose cast is DDB's item spell or the one read from the description. */
  static DESCRIPTION_SPELLS = ["Bane", "Banishment", "Bestow Curse", "Incendiary Cloud", "Earthquake"];

  abstract get weaponName(): string;

  /** The weapon's spells in each printing. */
  abstract get spells(): string[];

  get casts(): Parameters<typeof ownUseCasts>[1] {
    return this.spells.map((spell) => ({
      spell,
      period: "dawn" as const,
      ...(FatedTwinWeapon.SAVE_SPELLS.includes(spell) ? { dc: 18 } : {}),
      activation: { type: "action" as const, value: 1, condition: `While ${this.weaponName} is on your person` },
    }));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(`Release ${this.weaponName}`, {
        activationType: "bonus",
        condition: this.is2014
          ? `${this.weaponName} hovers in an unoccupied space within 5 feet of you; effects targeting it treat you as holding it, and it falls if you die`
          : `Toss ${this.weaponName} into the air to hover in your space; it stops hovering if you grasp it, move more than 50 feet from it, or die`,
      }),
      {
        duplicate: true,
        overrides: {
          name: "Hovering Attack",
          activationType: "bonus",
          activationCondition: this.is2014
            ? `While ${this.weaponName} hovers and you can see it: it flies up to 50 feet and makes one attack (or returns to your hand instead)`
            : `While ${this.weaponName} hovers: it flies up to 50 feet and attacks one creature within 5 feet of it, with your attack roll and ability modifier (or you grasp it instead, if it is within reach)`,
          overrideActivation: true,
          data: {
            // the weapon flies up to 50 feet before it attacks
            range: { value: "55", units: "ft", special: "", override: true },
            // the hovering attack exists only through the weapon's magic
            visibility: { requireMagic: true },
          },
        },
      },
      ...ownUseCastFallbacks(this.casts),
      ...ownUseCasts(this, this.casts.filter((cast) => !FatedTwinWeapon.DESCRIPTION_SPELLS.includes(cast.spell))),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, this.casts);
    dropOwnUseCastFallbacks(this, this.casts);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
