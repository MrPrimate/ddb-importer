import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { dropCastFallbacks, litWeaponEnchantment, offMidiHitPath, ownUseCastFallbacks, setItemCastDetails, weaponStrike } from "./_ItemActivities";

/**
 * Forgemaster's Might (The Griffon's Saddlebag: Book One, the maul and warhammer records): a +2 hammer
 * (DDB's) needing Strength 17. A Bonus Action and the words "light the forge" light it until you say
 * "quench" or drop or stow it (Light the Forge, a self enchantment): Bright Light in 20 feet and Dim
 * Light 20 feet beyond, an extra 1d8 Fire damage on a hit, and its Fire damage ignores Resistance (a
 * damage rule scoped to the hammer). It deals an extra 2d8 Bludgeoning damage to Constructs and
 * structures (Iron Raze). Creation (level 6) and fabricate each cast once per dawn as a Magic action,
 * and mending at will (DDB's casts).
 */
export default class ForgemastersMight extends WeaponProperties {

  static LIGHT = "Light the Forge";

  static CASTS: { spell: string; atWill?: boolean; activation: Omit<I5eActivityActivation, "override"> }[] = [
    { spell: "Creation", activation: { type: "action", value: 1, condition: "As a level 6 spell. Its conjured materials can be raw materials for fabricate, though they keep their limited duration" } },
    { spell: "Fabricate", activation: { type: "action", value: 1, condition: "Instead of the spell's normal casting time" } },
    { spell: "Mending", atWill: true, activation: { type: "action", value: 1, condition: "While attuned to the hammer: repairing metal, the break or tear can be up to 5 feet in any dimension" } },
  ];

  get isWeapon(): boolean {
    return ["weapon", "staff"].includes((this.ddbParser as DDBItem | undefined)?.parsingType ?? "");
  }

  // the root record keeps DDB's description-only utility and its casts
  override get stopDefaultActivity(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const fallbacks = ownUseCastFallbacks(ForgemastersMight.CASTS);
    if (!this.isWeapon) return fallbacks;
    return [
      offMidiHitPath({
        init: { name: ForgemastersMight.LIGHT, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "bonus",
          activationCondition: "Speak the command words \"light the forge\": flames curl up and heat the hammer's anvil head",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: { self: true },
            restrictions: { type: "weapon", allowMagical: true },
            duration: { value: "", units: "spec", special: "Until you use the command word \"quench\", or drop or stow the hammer", override: true },
          },
        },
      }),
      weaponStrike("Iron Raze", {
        parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "bludgeoning" })],
        condition: "An attack with the hammer against a Construct or a structure",
        requireMagic: true,
      }),
      ...fallbacks.map(offMidiHitPath),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...litWeaponEnchantment({
        name: "Forgemaster's Might: Lit",
        activity: ForgemastersMight.LIGHT,
        endName: "Quench",
        changes: [
          helper.unsignedAddChange(JSON.stringify({ number: 1, denomination: 8, bonus: "", types: ["fire"] }), 20, "activities[attack].damage.parts"),
        ],
        light: { bright: 20, dim: 40, color: "#ff9933" },
        description: "The hammer's anvil head burns: Bright Light in a 20-foot radius and Dim Light for an additional 20 feet, and an extra 1d8 Fire damage on a hit, ignoring Resistance to Fire.",
      }),
      ...DDBEnricherData.ignoreDamageReductionEffect("Forgemaster's Might: Ignore Fire Resistance", "fire", {
        immunity: false,
        conditions: [this.selfIdentifierFilter],
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Creation: { level: 6, activation: ForgemastersMight.CASTS[0].activation },
      Fabricate: { activation: ForgemastersMight.CASTS[1].activation },
      Mending: { activation: ForgemastersMight.CASTS[2].activation },
    });
    dropCastFallbacks(this, ForgemastersMight.CASTS.map((cast) => cast.spell));
  }

}
