import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { finishOwnUseCasts } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Chancellor's Crest, a Seal of Drakkenheim (Dungeons of Drakkenheim): read all writing and speak
 * any language (DDB's effect), and an action casts detect thoughts, sending or telepathic bond, each
 * once per dawn, with Intelligence, Wisdom or Charisma as the spellcasting ability (chosen at the
 * cast) and the proficiency bonus for the DC and attack bonus. The casts are DDB's item spells or the
 * ones read from the description. Crown Authority's rebuke comes from the Seal base.
 */
export default class ChancellorsCrest extends SealOfDrakkenheim {

  static ABILITY = "Use your choice of Intelligence, Wisdom or Charisma as the spellcasting ability";

  static CASTS = ["Detect Thoughts", "Sending", "Rary's Telepathic Bond"].map((spell) => ({
    spell,
    activation: actionActivation(ChancellorsCrest.ABILITY),
  }));

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, ChancellorsCrest.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }
}
