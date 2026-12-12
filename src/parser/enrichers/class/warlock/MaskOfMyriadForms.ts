import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch } from "../../data/ActivityShapes";

export default class MaskOfMyriadForms extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Alter Self",
      addItemConsume: false,
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }
}
