import DDBEnricherData from "../data/DDBEnricherData";
import { setThrownAttackMode, thrownDamageAttack } from "./_ItemActivities";

/**
 * Snaerispear (Northlands Worldbook), a base weapon: 1d6 Piercing, Finesse, and 1d8 when thrown
 * (DDB's Thrown property note), which gets an attack of its own (Thrown).
 */
export default class Snaerispear extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return thrownDamageAttack(this);
  }

  override async cleanup(): Promise<void> {
    setThrownAttackMode(this);
  }

}
