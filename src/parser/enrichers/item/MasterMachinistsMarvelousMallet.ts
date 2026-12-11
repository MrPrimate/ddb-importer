import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastCharges } from "./_ItemActivities";
import { activityDuration, activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Master Machinist's Marvelous Mallet: a charge casts the Mending cantrip, touching the hammer to
 * the object. The printed charge cost stands, although an item's cantrips are otherwise cast at will.
 * For 3 charges and a Bonus Action the hammer enchants a creature's armor for 1 minute, giving its
 * wearer +1 AC (one such enchantment per creature at a time). The weapon attack is instantaneous;
 * the parser gave it the enchantment's minute.
 */
export default class MasterMachinistsMarvelousMallet extends DDBEnricherData {

  static ENCHANT = "Enchant Armor";

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: { duration: instantDuration() },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(MasterMachinistsMarvelousMallet.ENCHANT, {
        activationType: "bonus",
        charges: "3",
        condition: "Touch a creature's armor with the hammer; a creature can only be affected by one of these enchantments at a time",
        range: activityRange({ units: "touch", value: "" }),
        targetCreature: true,
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Machinist's Enchantment",
        activityMatch: MasterMachinistsMarvelousMallet.ENCHANT,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The wearer's armor is enchanted: +1 bonus to Armor Class.",
        },
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.ac.bonus")],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Mending", charges: 1 }]);
  }

}
