import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Aastrika's Crown (Where Evil Lives): fire resistance (DDB's). Blend with the Blaze touches a
 * mundane flame twice per dawn, an item use each (DDB's record has none); the parse gave it a
 * 5-foot area. Magma Transport only works between the lava pools of the Molten Enclave.
 */
export default class AastrikasCrown extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Blend with the Blaze",
      activationType: "action",
      activationCondition: "Touch a Small or larger mundane flame: you take no damage from it and know the location of every Small or larger flame within 10 miles; as part of the action you can teleport to an unoccupied space within 5 feet of another flame you detect",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      addItemConsume: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Magma Transport", {
        activationType: "action",
        condition: "Within 10 feet of a lava pool in the Molten Enclave: teleport yourself and up to one willing creature within 10 feet of you to an unoccupied space within 10 feet of another lava pool in the lair",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
