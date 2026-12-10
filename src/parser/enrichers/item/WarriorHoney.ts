import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Warrior Honey (Northlands Worldbook): Advantage on your first Initiative roll within the next hour
 * and on your first melee attack roll. Each is its own 1 hour effect: with AC5e each applies once,
 * without it delete each by hand once used.
 */
export default class WarriorHoney extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Eat",
      data: { duration: activityDuration({ units: "hour", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const initiative = { name: "Warrior Honey: Initiative", activityMatch: "Eat" };
    const strike = { name: "Warrior Honey: First Strike", activityMatch: "Eat" };
    const initiativeText = "Advantage on the first Initiative roll you make within the hour.";
    const strikeText = "Advantage on the first melee attack roll you make within the hour.";
    return [
      {
        ...initiative,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("once", 20, "flags.automated-conditions-5e.initiative.advantage")],
        options: { transfer: false, durationSeconds: 3600, description: initiativeText },
      },
      {
        ...initiative,
        ac5eNever: true,
        changes: [helper.advantageInitiativeChange()],
        options: { transfer: false, durationSeconds: 3600, description: `${initiativeText} Delete this effect once you have rolled it.` },
      },
      {
        ...strike,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("once; actionType.mwak || actionType.msak", 20, "flags.automated-conditions-5e.attack.advantage")],
        options: { transfer: false, durationSeconds: 3600, description: strikeText },
      },
      {
        ...strike,
        ac5eNever: true,
        changes: [helper.advantageAttackChange("mwak"), helper.advantageAttackChange("msak")],
        options: { transfer: false, durationSeconds: 3600, description: `${strikeText} Delete this effect once you have made it.` },
      },
    ];
  }

}
