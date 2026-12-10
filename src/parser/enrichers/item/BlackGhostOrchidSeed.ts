import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Black Ghost Orchid Seed (Journeys through the Radiant Citadel): a creature that eats the seed is
 * affected by feign death (a cast spending the seed); a creature unaware of the pod's effect or
 * unwilling resists with a DC 16 Constitution save, the parsed save.
 */
export default class BlackGhostOrchidSeed extends DDBEnricherData {

  static SPELL = "Feign Death";

  override get activity(): IDDBActivityData {
    return {
      name: "Resist the Seed",
      activationType: "special",
      activationCondition: "A creature that eats the seed unaware or unwilling: on a success it is not affected (spend the eaten seed by hand); on a failure use Feign Death",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(BlackGhostOrchidSeed.SPELL)
      ? []
      : [itemCast(BlackGhostOrchidSeed.SPELL, { charges: 1 })];
  }

  /** The seed is eaten or ground up: spending its use takes one from the stack (the parse kept it spent). */
  override get override(): IDDBOverrideData {
    return { uses: { spent: 0, max: "1", recovery: [], autoDestroy: true } };
  }

  /** The cast, built or shipped, spends the seed. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: BlackGhostOrchidSeed.SPELL, charges: 1 }]);
  }

}
