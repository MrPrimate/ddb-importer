import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts } from "./_ItemActivities";

/**
 * Zephyr Armor (Bigby Presents: Glory of the Giants), the root and its three armors (the hint):
 * Advantage on Acrobatics checks and Dexterity saving throws (DDB's). Invoking the rune casts wind
 * wall (DC 15) once per dawn: DDB's item spell or the one read from the description.
 */
export default class ZephyrArmor extends DDBEnricherData {

  static CASTS = [{ spell: "Wind Wall", dc: 15 }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, ZephyrArmor.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
