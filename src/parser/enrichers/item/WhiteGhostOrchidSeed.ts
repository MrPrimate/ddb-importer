import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCastSpellName, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";
import { limitedUses } from "../data/ActivityShapes";

/**
 * White Ghost Orchid Seed (Journeys through the Radiant Citadel): ground and scattered over a dead body,
 * the body is affected by resurrection (a cast spending the seed); eaten, it does nothing.
 */
export default class WhiteGhostOrchidSeed extends DDBEnricherData {

  static SPELL = "Resurrection";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(WhiteGhostOrchidSeed.SPELL)
      ? []
      : [itemCast(WhiteGhostOrchidSeed.SPELL, { charges: 1 })];
  }

  /** The seed is eaten or ground up: spending its use takes one from the stack (the parse kept it spent). */
  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "1", autoDestroy: true }) };
  }

  /** The cast, built or shipped, spends the seed, and takes as long as scattering it, not the spell's hour. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: WhiteGhostOrchidSeed.SPELL, charges: 1 }]);
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== WhiteGhostOrchidSeed.SPELL) continue;
      activity.activation = {
        type: "special", value: null, condition: "Grind the seed and scatter it over a dead body", override: true,
      } as I5eActivity["activation"];
    }
  }

}
