import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch, limitedUses } from "../../data/ActivityShapes";

export default class VoiceOfDeath extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Speak with Dead",
      addItemConsume: true,
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }

  // DDB ships no action (and so no limited use) for this feature; the activities consume item uses, which need a max
  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "1", spent: null, period: "sr" }),
    };
  }

}
