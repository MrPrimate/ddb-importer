import WeaponProperties from "./_WeaponProperties";
import DDBEnricherData from "../data/DDBEnricherData";
import { attunedChange, itemActivityId, weaponDamageEnchantment, weaponStrike } from "./_ItemActivities";

/**
 * Wildman's Spinning Cleaver (The Griffon's Saddlebag: Book One): a +2 Handaxe that flies back to your hand after a
 * ranged attack (the Returning property, added while attuned by a self-enchantment). Once on each of your turns while
 * your Rage is active, a ranged attack with it can be followed by a second ranged attack against a different target
 * within 10 feet of the first, even beyond its long range, rolled as if at the first target's range (Rebounding Throw).
 */
export default class WildmansSpinningCleaver extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const rebound = weaponStrike("Rebounding Throw", {
      parts: [],
      condition: "Once on each of your turns while your Rage is active, as part of a ranged attack with the cleaver: a different target within 10 feet of the first, even beyond the long range, attacked as if at the first target's range",
      requireMagic: true,
    });
    if (rebound.build) rebound.build.activationOverride = { type: "special", value: null, condition: rebound.build.activationOverride?.condition ?? "" };
    foundry.utils.setProperty(rebound, "overrides.data.attack.type", { value: "ranged", classification: "weapon" });
    // rolled at the first target's range: a special range keeps AC5e from measuring the second target's distance
    foundry.utils.setProperty(rebound, "overrides.data.range", { value: null, long: null, units: "spec", special: "Within 10 feet of the first target, at the first target's range (apply its long-range Disadvantage by hand)", override: true });
    return [rebound];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponDamageEnchantment("Wildman's Spinning Cleaver: Returning", [
        attunedChange(DDBEnricherData.ChangeHelper.unsignedAddChange("ret", 20, "system.properties")),
      ], {
        description: "While you are attuned to the cleaver, it flies back to your hand immediately after you hit or miss with a ranged attack using it.",
      }),
    ];
  }

  // a handaxe attack defaults to its one-handed mode: the rebound is a throw
  override async cleanup(): Promise<void> {
    foundry.utils.setProperty(this.data, `flags.dnd5e.last.${itemActivityId("Rebounding Throw")}.attackMode`, "thrown");
  }

}
