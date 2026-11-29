import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Black Crystal Tablet (Waterdeep: Dungeon of the Mad Mage): as an action, eyebite or gate (its
 * portal links only to the Far Realm), sharing the tablet's one use per dawn (the text parse's item
 * use); built when DDB ships no item spell. Attuning calls for a DC 20 Wisdom save at the end of
 * the next long rest or a random long-term madness, a save on yourself spending nothing (the parse
 * gave it the use).
 */
export default class BlackCrystalTablet extends DDBEnricherData {

  static SPELLS = ["Eyebite", "Gate"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Far Realm Madness",
      activationType: "special",
      activationCondition: "At the end of your next long rest after attuning; on a failure, a random form of long-term madness",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      data: {
        save: { ability: ["wis"], dc: { calculation: "", formula: "20" } },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return BlackCrystalTablet.SPELLS.filter((spell) => !shipped.includes(spell)).map((spell) => itemCast(spell, { charges: 1 }));
  }

  // the shared use is set here, as a character's inventory record can carry no limited use for the
  // text parse to read
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, BlackCrystalTablet.SPELLS.map((spell) => ({ spell, charges: 1 })));
    setItemCastDetails(data, {
      Gate: { activation: { type: "action", value: 1, condition: "The portal links only to the Far Realm" } },
    });
  }

}
