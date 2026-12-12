import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Carrion Breath: "While poisoned in this way, a creature has disadvantage on death saving throws",
 * so the breath's Poisoned effect also carries death save Disadvantage.
 */
export default class CarrionBreath extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Carrion Breath: Poisoned",
        statuses: ["Poisoned"],
        options: { durationSeconds: 60, description: "Poisoned, with Disadvantage on death saving throws. Repeat the save at the end of each turn." },
        changes: [DDBEnricherData.ChangeHelper.disadvantageDeathSaveChange()],
      },
    ];
  }

}
