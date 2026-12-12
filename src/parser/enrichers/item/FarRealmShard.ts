import DDBEnricherData from "../data/DDBEnricherData";
import { METAMAGIC_CONDITION, ROUND_DURATION } from "./_PlanarShard";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Far Realm Shard (Tasha's Cauldron of Everything): when you use a Metamagic option, a tentacle
 * strikes a creature you can see within 30 feet: a Charisma save against your spell save DC or 3d6
 * psychic damage and Frightened of you until the start of your next turn, as the official copy.
 */
export default class FarRealmShard extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Slimy Tentacle",
      activationType: "special",
      activationCondition: METAMAGIC_CONDITION,
      data: {
        damage: damagePatch({ onSave: "none" }),
        duration: ROUND_DURATION,
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Far Realm Shard: Frightened",
        statuses: ["Frightened"],
        activityMatch: "Slimy Tentacle",
        options: { transfer: false, expiry: "sourceStart" },
      },
    ];
  }

}
