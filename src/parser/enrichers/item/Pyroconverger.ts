import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";

/**
 * Pyroconverger (Guildmasters' Guide to Ravnica): an action for a 10-foot cone of fire (DC 13
 * Dexterity, 4d6 fire, half on a success), usable until it malfunctions. Each use calls for a d10
 * plus the uses since the last long rest; 11 or more and it malfunctions, dealing 4d6 fire to you,
 * and can't be used again until a long rest.
 *
 * The item's uses count the shots since the last long rest: each shot spends one, so the check
 * adds the spent count, this shot included. Ten uses are enough, as a tenth shot always totals 11.
 * The malfunction spends whatever is left. DDB reads the malfunction's damage as a second part
 * of the cone's and the item as once per long rest.
 */
export default class Pyroconverger extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Project Fire",
      primaryOnly: true,
      data: {
        damage: { onSave: "half", parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] })] },
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const parts = [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] })];
    return [
      itemActivity("Malfunction Check", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "After each use; on 11 or higher it malfunctions",
        data: { roll: { formula: "1d10 + @item.uses.spent", prompt: false, visible: true, name: "Malfunction Check" } },
      }),
      itemActivity("Malfunction", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationCondition: "The check totals 11 or higher; it can't be used again until you finish a long rest",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "@item.uses.value",
        data: {
          damage: { parts },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        generateDamage: true,
        damageParts: parts,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10", [{ period: "lr", type: "recoverAll" }]);
  }

}
