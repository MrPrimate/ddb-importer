import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Feywrought and Gloomwrought Armor (The Book of Many Things): Advantage on saves to avoid or end one
 * condition while worn (with AC5e, automatic on a save that would apply it, an opt-in to end it), and 3
 * charges (1d3 at dawn, DDB's) to cast one spell at DC 15. The parse made a utility or nothing.
 */
export default abstract class WroughtArmor extends DDBEnricherData {

  abstract get condition(): string;

  abstract get spell(): string;

  /** "use an action to" when the text says so; otherwise the spell's own casting time */
  get activation(): I5eActivityActivation | null {
    return null;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(this.spell) ? [] : [itemCast(this.spell, { charges: 1, dc: 15 })];
  }

  override get effects(): IDDBEffectHint[] {
    const name = `${this.name.split(",")[0]}: ${this.condition[0].toUpperCase()}${this.condition.slice(1)} Saves`;
    return [{
      name,
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: `Advantage on saving throws to avoid or end the ${this.condition} condition on yourself.`,
      },
      // automatic against a save that would apply it; an opt-in to end it, as nothing in an
      // end-of-turn save names the condition (as _FrightenedSaveAdvantage)
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(`riderStatuses.${this.condition}`, 20, "flags.automated-conditions-5e.save.advantage"),
        DDBEnricherData.ChangeHelper.ac5eChange(
          `optin; name=${name}; description=A saving throw to end the ${this.condition} condition; rollingActor.statuses.${this.condition} && !riderStatuses.${this.condition}`,
          20,
          "flags.automated-conditions-5e.save.advantage",
        ),
      ],
    }];
  }

  /** The cast, built or shipped: a charge, DC 15. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: this.spell, charges: 1, dc: 15 }]);
    setItemCastDetails(this.data, { [this.spell]: { dc: 15, ...(this.activation ? { activation: this.activation } : {}) } });
  }

}
