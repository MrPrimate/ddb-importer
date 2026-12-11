import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { finishOwnUseCasts } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Steward's Seal, a Seal of Drakkenheim (Dungeons of Drakkenheim): mage hand, prestidigitation,
 * purify food and drink and unseen servant at will, and an action casts animate objects, create
 * food and water, dispel magic or telekinesis, each once per dawn, all with Intelligence, Wisdom or
 * Charisma as the spellcasting ability (chosen at the cast) and the proficiency bonus for the DC and
 * attack bonus. The casts are DDB's item spells or those read from the description. Crown Authority's rebuke comes from
 * the Seal base.
 */
export default class StewardsSeal extends SealOfDrakkenheim {

  static ABILITY = "Use your choice of Intelligence, Wisdom or Charisma as the spellcasting ability";

  static AT_WILL = ["Mage Hand", "Prestidigitation", "Purify Food and Drink", "Unseen Servant"];

  static DAWN = ["Animate Objects", "Create Food and Water", "Dispel Magic", "Telekinesis"];

  static CASTS = [
    ...StewardsSeal.AT_WILL.map((spell) => ({ spell, atWill: true })),
    ...StewardsSeal.DAWN.map((spell) => ({ spell })),
  ].map((cast) => ({ ...cast, activation: actionActivation(StewardsSeal.ABILITY) }));

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, StewardsSeal.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }
}
