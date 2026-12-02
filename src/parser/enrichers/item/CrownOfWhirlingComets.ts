import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemCast, itemFeature, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Crown of Whirling Comets (The Book of Many Things): 6 charges (1d6 at dawn, DDB's). Star Flight, a
 * bonus action for a charge: 10 minutes of flying speed equal to your walking speed, hovering (DDB
 * gave the flying speed always: it is the activity's effect). Starlight Strike, an action: one bolt
 * of 2d4 cold per charge spent, each hitting a creature you can see within 120 feet (more charges
 * scale the dice for bolts at one target; roll again for others). Whirling Hail: ice storm, 3 charges,
 * DC 16.
 */
export default class CrownOfWhirlingComets extends DDBEnricherData {

  static SPELL = "Ice Storm";

  override get activity(): IDDBActivityData {
    return {
      name: "Starlight Strike",
      activationType: "action",
      activationCondition: "One bolt per charge, each automatically hitting a creature you can see within 120 feet; spend more charges for more bolts at one target",
      addItemConsume: true,
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "6",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "120", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, type: "cold", scalingMode: "whole", scalingNumber: 2 })] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Star Flight", {
        activationType: "bonus",
        condition: "While wearing the crown: you glow faintly with starlight while flying",
        charges: "1",
        duration: { value: "10", units: "minute" },
        effects: true,
      }),
      ...(shippedItemSpellNames(this).includes(CrownOfWhirlingComets.SPELL) ? [] : [itemCast(CrownOfWhirlingComets.SPELL, { charges: 3, dc: 16 })]),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Star Flight",
      activityMatch: "Star Flight",
      options: { transfer: false, durationSeconds: 600, description: "A flying speed equal to your walking speed, and you can hover." },
      changes: [
        helper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.fly"),
        helper.overrideChange("true", 20, "system.attributes.movement.hover"),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly", "system.attributes.movement.hover"]),
    };
  }

  /** Whirling Hail, built or shipped: 3 charges at DC 16. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: CrownOfWhirlingComets.SPELL, charges: 3, dc: 16 }]);
    setItemCastDetails(this.data, { [CrownOfWhirlingComets.SPELL]: { dc: 16 } });
  }

}
