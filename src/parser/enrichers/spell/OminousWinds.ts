import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Up to three targets, one more per slot level above 2nd. A failed save subtracts 1d12 from the
 * target's attack rolls and saving throws for the minute.
 */
export default class OminousWinds extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "@item.level + 1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        options: {
          durationSeconds: 60,
          description: "Subtract 1d12 from your attack rolls and saving throws.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("-1d12", 0, "system.rolls.attack.mwak.bonus"),
          DDBEnricherData.ChangeHelper.signedAddChange("-1d12", 0, "system.rolls.attack.rwak.bonus"),
          DDBEnricherData.ChangeHelper.signedAddChange("-1d12", 0, "system.rolls.attack.msak.bonus"),
          DDBEnricherData.ChangeHelper.signedAddChange("-1d12", 0, "system.rolls.attack.rsak.bonus"),
          DDBEnricherData.ChangeHelper.signedAddChange("-1d12", 20, "system.rolls.ability.save.bonus"),
        ],
      },
    ];
  }

}
