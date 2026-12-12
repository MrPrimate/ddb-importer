import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

/**
 * The rune enchants a melee weapon for the minute: its attacks deal an extra 1d8 Fire on a hit,
 * a damage part on the weapon. DDB made the cast a spell attack.
 */
export default class FireRune extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Inscribe Rune",
      removeDamageParts: true,
      data: {
        restrictions: weaponRestrictions({ categories: ["simpleM", "martialM"], allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Fire Rune",
        magicalBonus: {
          makeMagical: false,
          bonus: null,
          nameAddition: "Fire Rune",
        },
        options: {
          description: "A fire rune is etched into this melee weapon: its attacks deal an extra 1d8 Fire damage on a hit.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange(`[["1d8[fire]", "fire"]]`, 20, "system.damage.parts"),
        ],
      },
    ];
  }

}
