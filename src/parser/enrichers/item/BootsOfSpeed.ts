import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Boots of Speed: a Bonus Action doubles your speed for up to 10 minutes. The 2014 printing doubles
 * the walking speed; the 2024 one doubles "your Speed", which the official 2024 item applies to
 * every speed (here through dnd5e's movement multiplier, so flat bonuses are doubled
 * too). The 10-minute total per long rest and the Opportunity Attack Disadvantage are text.
 */
export default class BootsOfSpeed extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      targetType: "self",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        options: {
          transfer: false,
          durationSeconds: 600,
        },
        data: {
          system: {
            changes: this.is2014
              ? [DDBEnricherData.ChangeHelper.multiplyChange(2, 20, "system.attributes.movement.speeds.walk")]
              // the 2024 boots double "your Speed": dnd5e's movement multiplier doubles every speed after
              // flat bonuses (Longstrider), as the official item's per-speed doubling intends
              : [DDBEnricherData.ChangeHelper.movementMultiplierChange(2)],
          },
        },
      },
    ];
  }

}
