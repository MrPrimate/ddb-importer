import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Torpor (Torpor (Ingested) in 2014): DDB's DC 15 Constitution save at touch range, spending the
 * dose. A failure leaves the creature Poisoned for 4d6 hours, rolled by hand. The 2024 poison also
 * halves its Speed while Poisoned this way, and the 2014 one leaves it Incapacitated, so both ride on
 * the Poisoned effect in place of the parser's plain status.
 */
export default class Torpor extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const is2014 = this.is2014;
    return [{
      name: "Torpor: Poisoned",
      statuses: is2014 ? ["Poisoned", "Incapacitated"] : ["Poisoned"],
      changes: is2014 ? [] : [DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5")],
      options: {
        transfer: false,
        description: is2014
          ? "Poisoned and Incapacitated for 4d6 hours."
          : "Poisoned for 4d6 hours, and your Speed is halved while Poisoned this way.",
      },
    }];
  }

}
