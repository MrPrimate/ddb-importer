import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";

/**
 * Amulet of Immutability (The Griffon's Saddlebag: Book Two): Advantage on saves against
 * transmutation spells of 5th level or lower that would transform or control you (an AC5e opt-in);
 * choosing to succeed against polymorph is by hand.
 */
export default class AmuletOfImmutability extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSaveAdvantage(
      "Amulet of Immutability",
      "Saving throw against a transmutation spell of 5th level or lower that would transform or control you",
      "Advantage on saving throws against transmutation spells of 5th level or lower that would transform or control you. You can choose to succeed on the saving throw against polymorph.",
    );
  }

}
