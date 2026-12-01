import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Amethyst Lodestone (Fizban's Treasury of Dragons): Advantage on Strength saves while carried
 * (DDB's modifier), and 6 charges regaining 1d6 at dawn: Flight (bonus action, a charge, a flying
 * speed equal to your walking speed and hover for 10 minutes; DDB's modifier gave the flight
 * permanently), Gravitational Thrust (action, a charge, DC 18 Strength or pushed 20 feet; the parse
 * made it a bonus action lasting 10 minutes) and reverse gravity (3 charges, DC 18).
 */
export default class AmethystLodestone extends DDBEnricherData {

  static SPELL = "Reverse Gravity";

  override get activity(): IDDBActivityData {
    return {
      name: "Gravitational Thrust",
      activationType: "action",
      activationCondition: "A creature you can see; on a failure it is pushed up to 20 feet in a direction of your choice",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { onSave: "none", parts: [] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Flight", {
        activationType: "bonus",
        charges: "1",
        duration: { value: "10", units: "minute" },
        effects: true,
      }),
      ...(shippedItemSpellNames(this).includes(AmethystLodestone.SPELL)
        ? []
        : [itemCast(AmethystLodestone.SPELL, { charges: 3, dc: 18 })]),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Amethyst Lodestone: Flight",
      activityMatch: "Flight",
      options: { transfer: false, durationSeconds: 600, description: "A flying speed equal to your walking speed, and you can hover." },
      changes: [
        helper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.fly"),
        helper.overrideChange("true", 20, "system.attributes.movement.hover"),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d6" }]),
      // DDB's flying speed modifier is the Flight property, not a carried benefit
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]),
    };
  }

  /** The cast, built or shipped, spends 3 charges at DC 18. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: AmethystLodestone.SPELL, charges: 3, dc: 18 }]);
  }

}
