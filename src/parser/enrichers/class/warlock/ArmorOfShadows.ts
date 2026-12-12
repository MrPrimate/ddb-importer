import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch } from "../../data/ActivityShapes";

export default class ArmorOfShadows extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Mage Armor",
      addItemConsume: false,
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }
}
