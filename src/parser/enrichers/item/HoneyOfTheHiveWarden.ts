import DDBEnricherData from "../data/DDBEnricherData";
import NorthlandsHoney from "./_NorthlandsHoney";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Honey of the Hive Warden (Northlands Worldbook): Resistance to Poison for 1 hour, and once in that
 * hour Insect Plague (DC 15), whose swarm is bees dealing Poison damage instead of Piercing; the
 * damage type is changed on the card by hand.
 */
export default class HoneyOfTheHiveWarden extends NorthlandsHoney {

  get effectId(): string {
    return "ddbHoneyHiveWrdn";
  }

  get benefit(): string {
    return "Resistance to Poison damage.";
  }

  get benefitChanges(): IActiveEffectChangeData[] {
    return [DDBEnricherData.ChangeHelper.damageResistanceChange("poison")];
  }

  get spell(): string {
    return "Insect Plague";
  }

  override get castDetails(): NorthlandsHoney["castDetails"] {
    return {
      dc: 15,
      activation: actionActivation("Once while the honey lasts. The swarm is bees that deal Poison damage instead of Piercing damage"),
    };
  }

}
