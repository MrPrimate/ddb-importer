import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Stormrider Boots (Tal'Dorei Campaign Setting Reborn): activated as part of your movement once per
 * dawn (the item's use, kept spent across a re-import) until the end of your turn: a flying speed of 90
 * feet (DDB's was always on), opportunity attacks against you have Disadvantage, and each hostile
 * creature you move within 5 feet of makes a DC 15 Dexterity save or takes 3d8 lightning, once per
 * turn each (the parsed save, which no longer spends the use).
 */
export default class StormriderBoots extends DDBEnricherData {

  static RIDE = "Ride the Storm";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Storm Surge",
      activationType: "special",
      activationCondition: "While the boots are active: you move within 5 feet of a hostile creature (once per creature per turn)",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: instantDuration(),
        damage: { onSave: "none" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(StormriderBoots.RIDE, {
        condition: "As part of your movement",
        charges: "1",
        duration: { value: "", units: "spec", special: "Until the end of your turn" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Stormrider Boots: Riding the Storm",
      activityMatch: StormriderBoots.RIDE,
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("90", 20, "system.attributes.movement.speeds.fly")],
      options: { transfer: false, expiry: "turnEnd", description: "A flying speed of 90 feet; opportunity attacks against you have Disadvantage; hostile creatures you move within 5 feet of must save against the boots' lightning." },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
