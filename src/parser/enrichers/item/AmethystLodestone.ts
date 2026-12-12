import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature, itemUses, setItemCastCharges } from "./_ItemActivities";
import { activityDuration, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Amethyst Lodestone (Fizban's Treasury of Dragons): Advantage on Strength saves while carried
 * (DDB's modifier), and 6 charges regaining 1d6 at dawn: Flight (bonus action, a charge, a flying
 * speed equal to your walking speed and hover for 10 minutes; DDB's modifier gave the flight
 * permanently), Gravitational Thrust (action, a charge, DC 18 Strength or pushed 20 feet; the parse
 * made it a bonus action lasting 10 minutes) and reverse gravity (3 charges, DC 18; the cast is
 * DDB's item spell or the one read from the description).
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
        range: feetRange("60"),
        duration: instantDuration(),
        damage: damagePatch({ onSave: "none", parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Flight", {
        activationType: "bonus",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "10" }),
        effects: true,
      }),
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

  /** The reverse gravity cast spends 3 charges at DC 18. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: AmethystLodestone.SPELL, charges: 3, dc: 18 }]);
  }

}
