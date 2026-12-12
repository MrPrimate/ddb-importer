import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { damagePatch, feetRange, instantDuration, permanentDuration, rangedSpellAttack, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Everglacier Prosthesis (The Griffon's Saddlebag: Book Two): attached, it gives cold resistance
 * (DDB's) and your unarmed strikes with the limb deal cold damage instead of bludgeoning (an
 * enchantment on your Unarmed Strike). It has 6 icy spikes, regrowing 1d4 + 2 at dawn: an action
 * launches up to 3 at targets within 30 feet, a ranged spell attack at +7 each for 2d6 cold.
 */
export default class EverglacierProsthesis extends DDBEnricherData {

  static ICY = "Icy Limb";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Launch a Spike",
      activationType: "action",
      activationCondition: "One action launches up to 3 spikes at one or more targets: one attack roll per spike",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noeffect: true,
      allowCritical: true,
      // the factory leaves attacks visible unattuned, as weapon swings; this is the prosthesis's magic
      requireMagic: true,
      data: {
        attack: rangedSpellAttack({ bonus: "7", flat: true }),
        damage: damagePatch({
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["cold"] })],
        }),
        range: feetRange("30"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(EverglacierProsthesis.ICY, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "Enchant your Unarmed Strike: strikes with the prosthetic limb deal cold damage instead of bludgeoning. Remove the enchantment if the limb is detached",
        data: {
          restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
          duration: permanentDuration(),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Everglacier Prosthesis: Icy Limb",
        activityMatch: EverglacierProsthesis.ICY,
        changes: [DDBEnricherData.ChangeHelper.overrideChange("cold", 30, "system.damage.base.types")],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Unarmed strikes with the icy limb deal cold damage instead of bludgeoning." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d4 + 2" }]);
  }

}
