import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, visibilityPatch } from "../data/ActivityShapes";

/**
 * The caster attacks with their own weapon, so the spell carries what happens on a hit: Dark Aura
 * marks the target until the start of the caster's next turn, Extra Attack Damage is the extra
 * necrotic (no dice before 5th level, then 1d8 per cantrip tier), and Aura Damage is what the
 * target takes if it attacks or casts a spell before then (1d8, growing with the same tiers).
 */
export default class VengefulBlade extends DDBEnricherData {

  static TARGET: I5eActivityTarget = { override: true, affects: { type: "creature", count: "1" }, template: {} };

  static RANGE: I5eActivityRange = { override: true, value: "5", units: "ft" };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Dark Aura",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: false,
          generateDamage: false,
          generateRange: true,
          rangeOverride: VengefulBlade.RANGE,
          generateTarget: true,
          targetOverride: VengefulBlade.TARGET,
          generateActivation: true,
          activationOverride: activityActivation({ type: "special", value: 1, condition: "The weapon attack hits" }),
        },
        overrides: {
          data: { sort: 1 },
        },
      },
      {
        init: {
          name: "Extra Attack Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          noeffect: true,
          generateConsumption: false,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({
            type: "necrotic",
            scalingMode: "whole",
            scalingFormula: "1d8",
          })],
          generateRange: true,
          rangeOverride: VengefulBlade.RANGE,
          generateTarget: true,
          targetOverride: VengefulBlade.TARGET,
          generateActivation: true,
          activationOverride: activityActivation({ type: "special", value: 1, condition: "The weapon attack hits" }),
        },
        overrides: {
          allowCritical: true,
          data: {
            sort: 2,
            // no extra damage before 5th level; dnd5e reads a cantrip's visibility level from the
            // character level
            visibility: visibilityPatch({ minLevel: 5, maxLevel: null }),
          },
        },
      },
      {
        init: {
          name: "Aura Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          noeffect: true,
          generateConsumption: false,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 })],
          generateRange: true,
          rangeOverride: VengefulBlade.RANGE,
          generateTarget: true,
          targetOverride: VengefulBlade.TARGET,
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "The target makes an attack or casts a spell",
          }),
        },
        overrides: {
          data: {
            _id: "ddbVengefulBlDa1",
            sort: 3,
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      activityMatch: "Dark Aura",
      name: "Vengeful Blade: Dark Aura",
      options: {
        // "radiates a dark aura of energy until the start of your next turn"
        expiry: "sourceStart",
        description: `If you make an attack or cast a spell before the start of the caster's next turn, [[/item ${this.data.name} activity="Aura Damage"]](you take necrotic damage), and the spell ends.`,
      },
      daeSpecialDurations: ["1Attack", "1Spell"],
    }];
  }

}
