import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { castFallbacks, dropCastFallbacks, itemFeature, itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Crown of Westemär, a Seal of Drakkenheim (Dungeons of Drakkenheim): 3 charges (DDB's), one
 * regained every ten years (by hand), and an action and a charge cast wish (DDB's item spell or the
 * one read from the description, with a Cast Wish utility standing in when the spell is not in the
 * compendium). Seated on the Throne of
 * Drakkenheim, an action links you telepathically to a dragon or twelve gargoyles within 100 miles
 * until the start of your next turn, through whose senses you perceive (Throne Link). Crown
 * Authority's rebuke comes from the Seal base; the guardians' obedience is left to the description.
 */
export default class CrownOfWestemar extends SealOfDrakkenheim {

  static CASTS = [{ spell: "Wish", charges: 1 }];

  override get sealActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks(CrownOfWestemar.CASTS.map((cast) => ({ ...cast, condition: "While wearing the crown" }))),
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
