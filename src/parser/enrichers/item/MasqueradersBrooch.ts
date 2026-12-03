import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Masquerader's Brooch (Arcana Unleashed: Deadfall): Illusory Fashion, a Bonus Action illusion over
 * your belongings for 1 hour (the parse targeted a creature), and Shifting Guise, Alter Self at will
 * as a Magic action, Change Appearance only and without Concentration. DDB ships no item spell, so
 * the cast is built, with a "Cast Alter Self" utility when the spell is missing from the compendium.
 */
export default class MasqueradersBrooch extends DDBEnricherData {

  static SPELL = "Alter Self";

  override get activity(): IDDBActivityData {
    return {
      name: "Illusory Fashion",
      activationType: "bonus",
      activationCondition: "While wearing or holding the brooch; ends early if the brooch is removed. A creature taking the Study action discerns it with a DC 13 Intelligence (Investigation) check",
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "1", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: MasqueradersBrooch.SPELL, condition: "Change Appearance option only, no Concentration required" }]),
      ...(shippedItemSpellNames(this).includes(MasqueradersBrooch.SPELL) ? [] : [itemCast(MasqueradersBrooch.SPELL)]),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [MasqueradersBrooch.SPELL]);
    setItemCastUses(this.data, { unlimited: [MasqueradersBrooch.SPELL] });
    setItemCastDetails(this.data, {
      [MasqueradersBrooch.SPELL]: {
        activation: { type: "action", value: 1, condition: "While wearing or holding the brooch: the Change Appearance option only" },
        ignoreProperties: ["concentration"],
      },
    });
  }

}
