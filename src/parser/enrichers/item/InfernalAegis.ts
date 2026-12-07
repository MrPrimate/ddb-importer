import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, litWeaponEnchantment, setItemCastDetails } from "./_ItemActivities";

const ABLAZE = "While the shield is ablaze";

/**
 * Infernal Aegis (The Griffon's Saddlebag: Book One): a +1 Shield granting Fire Resistance (DDB's
 * bonus and effect). A Bonus Action and a command word wreathe it in harmless flames shedding Bright
 * Light in 20 feet and Dim Light 20 feet beyond until repeated or you stop holding it (Ignite the
 * Shield, a self enchantment with a light rider, which the same command douses). While ablaze, its 4
 * charges (1d4 back at dawn, DDB's) cast fire shield (warm only, 2) or hellish rebuke (DC 16, 1).
 */
export default class InfernalAegis extends DDBEnricherData {

  static IGNITE = "Ignite the Shield";

  static CASTS = [
    { spell: "Fire Shield", charges: 2, condition: `${ABLAZE}. Warm shield only` },
    { spell: "Hellish Rebuke", charges: 1, dc: 16, activationType: "reaction" as TActivationCost, condition: ABLAZE },
  ];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: InfernalAegis.IGNITE,
      activationType: "bonus",
      activationCondition: "Speak the command word while holding the shield: harmless flames wreathe it until you repeat the command word as a Bonus Action or stop holding it",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        enchant: { self: true },
        restrictions: { type: "equipment", allowMagical: true },
        duration: { value: "", units: "spec", special: "Until you repeat the command word or stop holding the shield", override: true },
        target: { override: true, affects: { type: "self", count: "", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(InfernalAegis.CASTS);
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Infernal Aegis: Ablaze",
      activity: InfernalAegis.IGNITE,
      endName: "Douse the Shield",
      changes: [],
      light: { bright: 20, dim: 40, color: "#ff6a00", animation: "torch" },
      description: "The shield is wreathed in harmless flames, shedding Bright Light in a 20-foot radius and Dim Light for an additional 20 feet.",
    });
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Fire Shield": { activation: { type: "action", value: 1, condition: `${ABLAZE}. Warm shield only` } },
      "Hellish Rebuke": {
        dc: 16,
        activation: { type: "reaction", value: 1, condition: `${ABLAZE}: you take damage from a creature you can see within 60 feet` },
      },
    });
    dropCastFallbacks(this, InfernalAegis.CASTS.map((cast) => cast.spell));
  }

}
