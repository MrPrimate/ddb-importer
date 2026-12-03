import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { castFallbacks, dropCastFallbacks, itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Crown of Westemär, a Seal of Drakkenheim (Dungeons of Drakkenheim): 3 charges (DDB's), one
 * regained every ten years (by hand), and an action and a charge cast wish. Seated on the Throne of
 * Drakkenheim, an action links you telepathically to a dragon or twelve gargoyles within 100 miles
 * until the start of your next turn, through whose senses you perceive (Throne Link). Crown
 * Authority's rebuke comes from the Seal base; the guardians' obedience is left to the description.
 */
export default class CrownOfWestemar extends SealOfDrakkenheim {

  static CASTS = [{ spell: "Wish", charges: 1 }];

  override get sealActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(CrownOfWestemar.CASTS.map((cast) => ({ ...cast, condition: "While wearing the crown" }))),
      ...CrownOfWestemar.CASTS.filter((cast) => !shipped.includes(cast.spell)).map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      itemFeature("Throne Link", {
        activationType: "action",
        condition: "While seated on the Throne of Drakkenheim: one dragon or twelve gargoyles within 100 miles of Castle Drakken; you can command them and use one creature's senses, while deaf and blind to your own",
        range: { value: "100", units: "mi" },
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, CrownOfWestemar.CASTS);
    dropCastFallbacks(this, CrownOfWestemar.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
