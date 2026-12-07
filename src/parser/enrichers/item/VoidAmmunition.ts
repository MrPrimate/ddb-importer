import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Void Ammunition (The Griffon's Saddlebag: Book One), every ammunition record: attacks with it deal
 * Psychic damage instead of Piercing, so the piece replaces the firing weapon's damage with its own dice
 * as Psychic (as Grim Hollow's damage-type ammunition does). It is silent, leaves no wound and vanishes
 * after hitting or missing (DDB's utility, made a passive note). The replacement keeps only the weapon's
 * dice count and size, so the Void Needle, fired from a Blowgun whose damage is a flat 1, deals a flat 1.
 * A flat bonus or custom formula on the weapon's base damage is not carried over. A firearm that carries
 * its dice on its attack rather than as base damage (the Gunslinger firearms) has no base dice to read, so
 * the Psychic part rolls nothing usable there: change those rolls by hand.
 */
export default class VoidAmmunition extends DDBEnricherData {

  get isAmmunition(): boolean {
    return this.data.type === "consumable";
  }

  get isNeedle(): boolean {
    return (this.ddbParser?.originalName ?? this.data.name ?? "").includes("Needle");
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAmmunition) return null;
    return {
      name: "Shadow Shot",
      activationType: "special",
      activationCondition: "The ammunition makes no sound when fired or striking a surface, leaves no discernible wounds, and vanishes after hitting or missing",
      overrideActivation: true,
      noConsumeTargets: true,
      data: { range: { value: null, units: "self", special: "", override: true } },
    };
  }

  override get override(): IDDBOverrideData {
    if (!this.isAmmunition) return {};
    // a dice expression, so dnd5e sees a die and adds the ability modifier itself
    return {
      data: {
        system: {
          damage: {
            base: DDBEnricherData.basicDamagePart({
              customFormula: this.isNeedle ? "1" : "(@item.damage.base.number)d(@item.damage.base.denomination)",
              types: ["psychic"],
            }),
            replace: true,
          },
        },
      },
    };
  }

}
