import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks } from "./_ItemActivities";

/**
 * Steward's Seal, a Seal of Drakkenheim (Dungeons of Drakkenheim): mage hand, prestidigitation,
 * purify food and drink and unseen servant at will, and an action casts animate objects, create
 * food and water, dispel magic or telekinesis, each once per dawn, all with Intelligence, Wisdom or
 * Charisma as the spellcasting ability (chosen at the cast) and the proficiency bonus for the DC and
 * attack bonus. The casts are DDB's item spells or those read from the description, with a "Cast
 * <Spell>" utility when a spell is missing from the compendium. Crown Authority's rebuke comes from
 * the Seal base.
 */
export default class StewardsSeal extends SealOfDrakkenheim {

  static ABILITY = "Use your choice of Intelligence, Wisdom or Charisma as the spellcasting ability";

  static AT_WILL = ["Mage Hand", "Prestidigitation", "Purify Food and Drink", "Unseen Servant"];

  static DAWN = ["Animate Objects", "Create Food and Water", "Dispel Magic", "Telekinesis"];

  static CASTS = [
    ...StewardsSeal.AT_WILL.map((spell) => ({ spell, atWill: true })),
    ...StewardsSeal.DAWN.map((spell) => ({ spell })),
  ].map((cast) => ({ ...cast, activation: { type: "action" as const, value: 1, condition: StewardsSeal.ABILITY } }));

  override get sealActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks(StewardsSeal.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, StewardsSeal.CASTS);
    dropOwnUseCastFallbacks(this, StewardsSeal.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
