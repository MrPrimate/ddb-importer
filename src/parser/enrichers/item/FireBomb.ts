import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Fire Bomb (Grim Hollow): thrown with the Attack action at one space within 20 feet, a DC 15
 * Dexterity save for a creature there: on a failure 2d6 Slashing and 4d6 Fire damage and Burning.
 * Creatures adjacent to the space take half of that same roll, with no save, and don't burn: the
 * activation condition says to apply the roll at half to them. Throwing it spends the bomb.
 */
export default class FireBomb extends DDBEnricherData {

  get damageParts(): I5eDamagePart[] {
    return [
      DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["slashing"] }),
      DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] }),
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      primaryOnly: true,
      addItemConsume: true,
      activationType: "action",
      activationCondition: "An Attack action: one space you can see. Creatures adjacent to that space take half the rolled damage, without a save, and are not Burning",
      noTemplate: true,
      data: {
        range: { value: "20", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "1", type: "creature", choice: false, special: "The creature in the target space" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
        // an instantaneous throw stamps no expiry on Burning, which lasts until put out
        duration: instantDuration(),
        save: { ability: ["dex"], dc: { calculation: "", formula: "15" } },
        damage: { onSave: "none", parts: this.damageParts },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Fire Bomb: Burning",
      statuses: ["Burning"],
      activityMatch: "Throw",
      options: {
        transfer: false,
        description: "You are &Reference[Burning].",
      },
    }];
  }

}
