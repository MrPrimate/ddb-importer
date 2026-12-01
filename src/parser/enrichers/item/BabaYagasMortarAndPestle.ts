import DDBEnricherData from "../data/DDBEnricherData";
import BabaYagasMortar from "./BabaYagasMortar";
import BabaYagasPestle from "./BabaYagasPestle";
import { itemActivity, itemFeature, itemUses } from "./_ItemActivities";

/**
 * Baba Yaga's Mortar and Pestle (Tasha's Cauldron of Everything), the pair's record: the pestle's 12
 * charges (up to 3 for 1d8 force each on a melee hit, as the pestle's own record), Perfect Tools
 * (an action once per short or long rest), Primal Parts (the pestle grinds the mortar's contents for
 * 4d10 force damage at the start of each of your turns for a minute) and Traverse the Night. The
 * parser merged the charge damage and the grinding into one action spending a charge.
 */
export default class BabaYagasMortarAndPestle extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return BabaYagasMortar.TRAVERSE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      BabaYagasPestle.chargeDamage,
      itemFeature("Perfect Tools", {
        activationType: "action",
        condition: "Name a nonmagical plant, mineral or fluid worth 10 gp or less: the mortar fills with it",
        period: "sr",
      }),
      itemActivity("Primal Parts", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "action",
        activationCondition: "With the mortar within 5 feet: whatever is in the mortar takes the damage at the start of each of your turns until you stop it; only magic items are unaffected",
        targetType: "creatureOrObject",
        targetCount: 1,
        data: {
          damage: { parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["force"] })] },
          range: { value: "5", units: "ft", special: "", override: true },
          duration: { value: "1", units: "minute", special: "", override: true },
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "12", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
