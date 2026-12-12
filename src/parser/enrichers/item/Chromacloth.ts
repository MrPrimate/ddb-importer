import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemFeature, offMidiHitPath } from "./_ItemActivities";
import { permanentDuration, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Chromacloth (The Griffon's Saddlebag: Book One): a cloth sling in one of four colors, changed as a
 * Magic action (Change Color, a self-enchantment with a profile per color setting the sling's damage
 * type and naming the color). Its ammunition deals the color's damage type instead of bludgeoning;
 * before a color is picked the base damage offers all four. Worn as a headband or wrap, the first
 * damage of its color each dawn is resisted (Chroma Ward, DDB's dawn use).
 */
export default class Chromacloth extends WeaponProperties {

  static CHANGE = "Change Color";

  static COLORS = [
    { color: "Red", type: "fire" },
    { color: "Yellow", type: "lightning" },
    { color: "Green", type: "poison" },
    { color: "Blue", type: "cold" },
  ];

  static TYPES = Chromacloth.COLORS.map(({ type }) => type);

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemActivity(Chromacloth.CHANGE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "action",
        activationCondition: "While wearing or holding the cloth: red (Fire), yellow (Lightning), green (Poison) or blue (Cold). Pick the new color; picking the current one removes it, leaving all four types",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: permanentDuration(),
        },
      })),
      offMidiHitPath(itemFeature("Chroma Ward", {
        charges: "1",
        condition: "The first time you take damage of the cloth's color's type while wearing it as a headband or wrap: you have Resistance to that damage",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return Chromacloth.COLORS.map(({ color, type }) => ({
      name: `${color} Cloth`,
      type: "enchant",
      activityMatch: Chromacloth.CHANGE,
      changes: [
        helper.overrideChange(`{} (${color})`, 20, "name"),
        ...Chromacloth.TYPES.filter((other) => other !== type)
          .map((other) => helper.unsignedAddChange(`-${other}`, 20, "system.damage.base.types")),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: `The cloth is ${color.toLowerCase()}: the sling deals ${utils.capitalize(type)} damage, and Chroma Ward resists ${utils.capitalize(type)} damage.`,
      },
      data: { _id: utils.namedIDStub(`${color} Cloth`, { prefix: "ench", postfix: "ef" }) },
    }));
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const base = foundry.utils.getProperty(enricher.data, "system.damage.base") as I5eDamagePart | undefined;
        if (base) base.types = [...Chromacloth.TYPES];
      },
    };
  }

}
