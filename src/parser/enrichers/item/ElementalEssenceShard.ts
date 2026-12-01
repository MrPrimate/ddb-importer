import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { essenceRollActivity, INSTANT_DURATION, METAMAGIC_CONDITION, ROUND_DURATION } from "./_PlanarShard";

/**
 * Elemental Essence Shard (Tasha's Cauldron of Everything), the root and one record per essence;
 * each property fires when you use a Metamagic option. Air: fly 60 feet without provoking. Earth:
 * resistance to a damage type of your choice until the start of your next turn (one effect per
 * type offered on the card). Fire: a target of the spell burns for 2d10 fire damage at the start of
 * its next turn. Water: a 10 foot burst of 2d6 cold damage on creatures you choose, with a Strength
 * save against your spell save DC to avoid being pushed 10 feet and knocked Prone; the damage is
 * not saved against. The root rolls for the essence (the parser built the Fire and Water rows there).
 */
export default class ElementalEssenceShard extends DDBEnricherData {

  get essence(): string | null {
    const name = this.ddbParser.originalName;
    return name.includes(",") ? (name.split(",").pop() ?? "").trim() : null;
  }

  override get type(): IDDBActivityType | null {
    switch (this.essence) {
      case "Fire": return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
      case "Water": return DDBEnricherData.ACTIVITY_TYPES.SAVE;
      default: return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
    }
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    switch (this.essence) {
      case "Air":
        return {
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          name: "Air",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: you can immediately fly up to 60 feet without provoking opportunity attacks`,
          targetType: "self",
          rangeSelf: true,
          noTemplate: true,
          data: { duration: INSTANT_DURATION },
        };
      case "Earth":
        return {
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          name: "Earth",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: resistance to a damage type of your choice until the start of your next turn`,
          targetType: "self",
          rangeSelf: true,
          noTemplate: true,
          data: { duration: ROUND_DURATION },
        };
      case "Fire":
        return {
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          name: "Fire",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: one target of the spell that you can see catches fire and takes the damage at the start of its next turn`,
          targetType: "creature",
          targetCount: 1,
          noTemplate: true,
          data: {
            range: { value: null, units: "spec", special: "A target of the spell you can see", override: true },
            damage: { parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["fire"] })] },
            duration: INSTANT_DURATION,
          },
        };
      case "Water":
        return {
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
          name: "Water",
          activationType: "special",
          activationCondition: `${METAMAGIC_CONDITION}: each creature of your choice in the burst takes the damage; on a failed save it is pushed 10 feet away from you and falls Prone`,
          data: {
            range: { value: "", units: "self", special: "", override: true },
            target: {
              override: true,
              affects: { type: "creature", count: "", choice: true, special: "" },
              template: { count: "", contiguous: false, type: "radius", size: "10", width: "", height: "", units: "ft" },
            },
            save: { ability: ["str"], dc: { calculation: "spellcasting", formula: "" } },
            damage: { onSave: "full", parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["cold"] })] },
            duration: INSTANT_DURATION,
          },
        };
      default:
        return essenceRollActivity();
    }
  }

  override get effects(): IDDBEffectHint[] {
    switch (this.essence) {
      case "Earth":
        return DDBEnricherData.allDamageTypes().map((type) => ({
          name: `Earth Essence: ${utils.capitalize(type)} Resistance`,
          activityMatch: "Earth",
          options: { transfer: false, expiry: "sourceStart" },
          changes: [DDBEnricherData.ChangeHelper.damageResistanceChange(type)],
        }));
      case "Water":
        return [{
          name: "Water Essence: Prone",
          statuses: ["Prone"],
          activityMatch: "Water",
          options: { transfer: false },
        }];
      default:
        return [];
    }
  }

}
