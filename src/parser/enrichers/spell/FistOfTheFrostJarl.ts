import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Fist of the Frost Jarl: cast with a level 7+ slot it ignores Resistance to Cold damage. dnd5e
 * reports the cast level as `item.level` in the spell's roll data, so the rule checks it. DDB rolled
 * the grip's 2d8 with the Line's 4d8 (+1d8 per slot level above 4th): Cast is the 4d8 in the
 * 120-foot Line, and a grappled creature that ends its turn in the fist takes the slot-free Fist's
 * Grip. Only one Huge or smaller creature that failed is grappled, the caster's pick, so Grappled is
 * on the slot-free Seize rather than the save midi applies to every failure.
 */
export default class FistOfTheFrostJarl extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "cold", scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          choice: false,
          special: "",
          template: templatePatch({ type: "line", size: "120", width: "5", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Fist's Grip",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature grappled by the fist ends its turn",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "cold", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Seize",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "One Huge or smaller creature of your choice that failed the save",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }


  override get effects(): IDDBEffectHint[] {
    return [
      ...DDBEnricherData.ignoreDamageReductionEffect("Fist of the Frost Jarl: Level 7+", "cold", {
        immunity: false,
        conditions: [this.selfIdentifierFilter, { k: "item.level", o: "gte", v: 7 }],
      }),
      {
        name: "Fist of the Frost Jarl: Grappled",
        activityMatch: "Seize",
        statuses: ["Grappled"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are Grappled by a fist of ice (escape DC equals the caster's spell save DC) and take Cold damage when you end your turn in it. When you escape, the fist shatters.",
        },
      },
    ];
  }

}
