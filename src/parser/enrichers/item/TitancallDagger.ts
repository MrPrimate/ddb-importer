import SRDSummonItem from "./SRDSummonItem";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Titancall Dagger (Northlands Worldbook): a +2 dagger (DDB's bonus; its "Restriction: +2 to damage
 * rolls" attack is dropped). When you hit a creature with it you can summon a Frost Giant as a Bonus
 * Action, once per dawn (the SRD summon table's entry, which this extends, given a dawn use of its
 * own). The giant appears within 120 feet, is Friendly to you and your allies, and attacks the target
 * you name for 1 hour or until it drops to 0 Hit Points.
 */
export default class TitancallDagger extends SRDSummonItem {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return (super.additionalActivities ?? []).map((summon) => ({
      ...summon,
      overrides: {
        ...summon.overrides,
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          ...summon.overrides?.data,
          uses: limitedUses({ max: "1", period: "dawn" }),
        },
      },
    }));
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    for (const [id, activity] of Object.entries(this.data.system.activities ?? {}) as [string, I5eActivity][]) {
      if (activity.name?.startsWith("Restriction:")) delete this.data.system.activities[id];
    }
  }

}
