import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch } from "../../data/ActivityShapes";

export default class Channeler extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Guidance",
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }
}
