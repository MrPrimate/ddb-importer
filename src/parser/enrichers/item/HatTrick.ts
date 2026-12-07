import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails, setItemCastUses } from "./_ItemActivities";

/**
 * Hat Trick (The Griffon's Saddlebag: Book One): 3 charges, 1 back at dawn (DDB's). A charge casts find
 * familiar as a Magic action, pulling a rabbit (Weasel statistics) or dove (Owl statistics) from the
 * hat for up to 1 minute; it can't deliver spells. Worn, it casts prestidigitation (sensory effect or
 * minor creation only) at will, in place of DDB's charge.
 */
export default class HatTrick extends DDBEnricherData {

  static FAMILIAR = "A rabbit (Weasel statistics) or dove (Owl statistics) comes out of the hat. It can't deliver spells";

  static TRICK = "Only the sensory effect or minor creation (illusory image) options";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks([
      { spell: "Find Familiar", charges: 1, condition: `${HatTrick.FAMILIAR}. It lasts up to 1 minute` },
      { spell: "Prestidigitation", condition: HatTrick.TRICK },
    ]);
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Find Familiar": {
        activation: { type: "action", value: 1, condition: HatTrick.FAMILIAR },
        duration: { value: "1", units: "minute", special: "" },
      },
      "Prestidigitation": {
        activation: { type: "action", value: 1, condition: HatTrick.TRICK },
      },
    });
    setItemCastUses(this.data, { unlimited: ["Prestidigitation"] });
    dropCastFallbacks(this, ["Find Familiar", "Prestidigitation"]);
  }

}
