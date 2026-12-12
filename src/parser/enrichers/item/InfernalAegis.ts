import DDBEnricherData from "../data/DDBEnricherData";
import { litWeaponEnchantment, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, equipmentRestrictions, reactionActivation, selfEnchant, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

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
        enchant: selfEnchant(),
        restrictions: equipmentRestrictions({ allowMagical: true }),
        duration: specialDuration("Until you repeat the command word or stop holding the shield"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      } as Partial<I5eActivity>,
    };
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
      "Fire Shield": { activation: actionActivation(`${ABLAZE}. Warm shield only`) },
      "Hellish Rebuke": {
        dc: 16,
        activation: reactionActivation(`${ABLAZE}: you take damage from a creature you can see within 60 feet`),
      },
    });
  }
}
