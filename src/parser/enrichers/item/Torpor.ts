import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Torpor (Torpor (Ingested) in 2014): DDB's DC 15 Constitution save at touch range, spending the
 * dose. A failure leaves the creature Poisoned for 4d6 hours, rolled by hand. The 2024 poison also
 * halves its Speed while Poisoned this way, and the 2014 one leaves it Incapacitated, so both ride on
 * the Poisoned effect in place of the parser's plain status. A creature immune to Poisoned gets neither.
 */
export default class Torpor extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const is2014 = this.is2014;
    return [{
      name: "Torpor: Poisoned",
      activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
      statuses: is2014 ? ["Poisoned", "Incapacitated"] : ["Poisoned"],
      changes: is2014 ? [] : [DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5")],
      // dnd5e checks this before effects apply, so only immunity in the actor's own data counts
      data: {
        system: {
          conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } }),
        },
      },
      options: {
        transfer: false,
        description: is2014
          ? "Poisoned and Incapacitated for 4d6 hours."
          : "Poisoned for 4d6 hours, and your Speed is halved while Poisoned this way.",
      },
    }];
  }

}
