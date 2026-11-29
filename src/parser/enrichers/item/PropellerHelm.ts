import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Propeller Helm (Waterdeep: Dungeon of the Mad Mage): while worn, an action casts levitate with no
 * components (built when DDB ships no item spell; no stated limit, so at will). Each time the spell
 * ends there is a 50 percent chance the helm becomes nonmagical, a d100 roll.
 */
export default class PropellerHelm extends DDBEnricherData {

  static SPELL = "Levitate";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(shippedItemSpellNames(this).includes(PropellerHelm.SPELL) ? [] : [itemCast(PropellerHelm.SPELL)]),
      itemActivity("Magic Loss", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Each time the levitate spell ends: on 50 or lower the helm becomes nonmagical",
        data: { roll: { formula: "1d100", prompt: false, visible: true, name: "Magic Loss" } },
      }),
    ];
  }

}
