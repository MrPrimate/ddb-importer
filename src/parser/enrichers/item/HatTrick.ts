import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Hat Trick (The Griffon's Saddlebag: Book One): 3 charges, 1 back at dawn (DDB's). A charge casts find
 * familiar as a Magic action, pulling a rabbit (Weasel statistics) or dove (Owl statistics) from the
 * hat for up to 1 minute; it can't deliver spells. Worn, it casts prestidigitation (sensory effect or
 * minor creation only) at will, in place of DDB's charge.
 */
export default class HatTrick extends DDBEnricherData {

  static FAMILIAR = "A rabbit (Weasel statistics) or dove (Owl statistics) comes out of the hat. It can't deliver spells";

  static TRICK = "Only the sensory effect or minor creation (illusory image) options";

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Find Familiar": {
        activation: { type: "action", value: 1, condition: HatTrick.FAMILIAR },
        duration: durationPatch({ units: "minute", value: "1", special: "" }),
      },
      "Prestidigitation": {
        activation: { type: "action", value: 1, condition: HatTrick.TRICK },
      },
    });
    setItemCastUses(this.data, { unlimited: ["Prestidigitation"] });
  }
}
