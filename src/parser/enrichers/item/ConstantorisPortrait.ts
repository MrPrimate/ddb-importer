import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Constantori's Portrait (Keys from the Golden Vault), a sentient painting: while attuned you can
 * contact it telepathically as an action over any distance on the same plane (concentration), and
 * command it to guard its location; it then casts magic missile (3 missiles) for 1 of its 3 charges
 * at an enemy that starts its turn where it can see. The parse made a heal from the mending note
 * (the painting regaining 2d6 hit points), which is the object's own, so it is not an activity.
 */
export default class ConstantorisPortrait extends DDBEnricherData {

  static SPELL = "Magic Missile";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Telepathic Contact",
      activationType: "action",
      activationCondition: "While attuned, on the same plane as the painting (it can't contact you)",
      noConsumeTargets: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: null, units: "any", special: "", override: true },
        duration: { value: "", units: "spec", special: "While you concentrate", concentration: true, override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Guardian Portrait", {
        condition: "While attuned: name creatures as the painting's enemies; it guards its location until you tell it to stop or your attunement ends",
      }),
      ...(shippedItemSpellNames(this).includes(ConstantorisPortrait.SPELL) ? [] : [itemCast(ConstantorisPortrait.SPELL, { charges: 1 })]),
    ];
  }

  /** The cast, built or shipped, is the painting's: a charge when an enemy starts its turn in sight. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: ConstantorisPortrait.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [ConstantorisPortrait.SPELL]: { activation: { type: "special", value: null, condition: "The guarding painting casts it (3 missiles) when a creature it identifies as its enemy starts its turn in a space it can see, targeting that creature" } },
    });
  }

}
