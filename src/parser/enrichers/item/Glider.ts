import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";

/**
 * Glider (Obojima: Tales from the Tall Grass): held in both hands while falling, you descend 10 feet
 * per round and travel up to 50 feet horizontally. After each minute still in the air you make a
 * Strength save or let go: DC 10, rising by 2 with each save to a maximum of DC 20. The glider's six
 * uses count the saves (the DC reads the spent count, as dnd5e builds the card before spending), and
 * Land restores them. Once all six are spent the DC is at its cap and Hold On costs nothing, which
 * dnd5e skips rather than refusing, so the saves go on at DC 20 for as long as the flight lasts.
 * Operate is the action to steer.
 */
export default class Glider extends DDBEnricherData {

  static LAND = "Land";

  static OPERATE = "Operate";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hold On",
      activationType: "special",
      activationCondition: "After each minute you are still in the air: on a failure you let go and fall (Land resets the DC)",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "min(1, @item.uses.value)",
      data: {
        save: { ability: ["str"], dc: { calculation: "", formula: "min(20, 10 + 2 * @item.uses.spent)" } },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Glider.OPERATE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }, {
        activationOverride: { type: "action", value: 1, condition: "While gliding: change direction and avoid obstacles in your path" },
      }),
      itemActivity(Glider.LAND, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "When you land or let go: the next flight starts again at DC 10",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "-6",
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
    ];
  }

}
