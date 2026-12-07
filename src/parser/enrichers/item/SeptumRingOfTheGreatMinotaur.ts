import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Septum Ring of the Great Minotaur (The Griffon's Saddlebag: Book One): DDB's Strength increase and
 * Strength check Advantage are kept; the doubled carrying capacity is an encumbrance multiplier. Recalling
 * any path travelled in the last 24 hours is description only.
 */
export default class SeptumRingOfTheGreatMinotaur extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Septum Ring of the Great Minotaur: Mighty Bearer",
      changes: [
        // a multiply after the additive changes doubles whatever multiplier the actor already has
        DDBEnricherData.ChangeHelper.multiplyChange("2", 30, "system.attributes.encumbrance.multipliers.overall"),
      ],
      options: {
        transfer: true,
        description: "Your carrying capacity is doubled while you wear the ring.",
      },
    }];
  }

}
