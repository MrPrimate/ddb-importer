import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * Each slot level above 2nd adds a target, not damage: DDB's extra-target scaling arrives on the
 * damage modifier and reads as +1 damage per level. A later turn's bolt is a slot-free attack, as
 * Witch Bolt's ongoing damage is. A target with contamination is hit automatically, which is the
 * card's damage roll without the attack; the contamination a hit gives is recorded by hand.
 */
export default class WarpBolt extends DDBEnricherData {

  static boltDamage(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({
      number: 6,
      denomination: 6,
      type: "necrotic",
      scalingMode: "none",
      scalingNumber: null,
    });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        // the activity owns its target so the count can scale; targetType would also set range to self
        target: {
          override: true,
          prompt: true,
          affects: { count: "@item.level - 1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
      removeDamageParts: true,
      damageParts: [WarpBolt.boltDamage()],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "New Bolt",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: {
          type: "action",
          value: 1,
          condition: "On a later turn while the spell lasts",
        },
        target: {
          override: true,
          affects: { count: "@item.level - 1", type: "creature", choice: false, special: "" },
          template: {},
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          noeffect: true,
          generateRange: true,
          damageParts: [WarpBolt.boltDamage()],
        },
      }),
    ];
  }

}
