import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Stone of Golorr (Waterdeep: Dragon Heist): an artifact with 3 charges (1d3 back at dawn); while
 * holding it, 1 charge casts legend lore (built when DDB ships no item spell). Failed Memory: when
 * your attunement ends you make a DC 16 Wisdom save or forget the stone and what it told you, a save
 * on yourself spending nothing (the parse gave it a charge and a 30-foot area). The random artifact
 * properties are the GM's.
 */
export default class StoneOfGolorr extends DDBEnricherData {

  static SPELL = "Legend Lore";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Failed Memory",
      activationType: "special",
      activationCondition: "When your attunement to the stone ends; a remove curse has a 20 percent chance of restoring the memories",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      data: {
        save: { ability: ["wis"], dc: { calculation: "", formula: "16" } },
        duration: { value: "", units: "inst", special: "", override: true },
        // the save comes as the attunement ends, so it stays visible on an unattuned stone
        visibility: { requireMagic: false },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(StoneOfGolorr.SPELL)) return [];
    return [itemCast(StoneOfGolorr.SPELL, { charges: 1 })];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [
      { spell: StoneOfGolorr.SPELL, charges: 1 },
    ]);
  }

}
