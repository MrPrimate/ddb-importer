import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { bonusActivation } from "../data/ActivityShapes";

/**
 * The cast is DDB's melee spell attack; each later turn's bite is a slot-free bonus action attack
 * with the same damage, which still scales from the slot picked at use. The maggot (AC equal to the
 * spell save DC, 8 hit points per slot level) and the target's attacks on it are tracked by hand.
 */
export default class KrailsMaggot extends DDBEnricherData {

  static maggotDamage(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({
      number: 1,
      denomination: 8,
      bonus: "@mod",
      type: "necrotic",
      scalingMode: "whole",
      scalingNumber: 1,
    });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [KrailsMaggot.maggotDamage()],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Repeat Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: bonusActivation("On each of your later turns while the spell lasts"),
        build: {
          noeffect: true,
          generateAttack: true,
          generateDamage: true,
          generateRange: true,
          damageParts: [KrailsMaggot.maggotDamage()],
        },
      }),
    ];
  }

}
