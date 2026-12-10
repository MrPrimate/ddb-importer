import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Amulet of the Devout (Tasha's Cauldron of Everything), the root and the +1 to +3 records: a holy
 * symbol (a spellcasting focus, as the official copy) granting the spell attack and save DC bonus
 * (DDB's modifiers), and once per dawn a use of Channel Divinity that does not expend the feature's
 * use.
 */
export default class AmuletOfTheDevout extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Devout Channel",
      activationType: "special",
      activationCondition: "When you use your Channel Divinity feature: the use does not expend one of the feature's uses",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const properties = enricher.data.system.properties as string[];
        if (!properties.includes("foc")) properties.push("foc");
      },
    };
  }

}
