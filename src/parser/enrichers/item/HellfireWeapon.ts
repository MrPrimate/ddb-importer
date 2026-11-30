import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";

/**
 * Hellfire Weapon (every weapon record of the family): veins of hellfire shed dim light in a
 * 5-foot radius, a transfer effect lighting the wielder's token while the weapon is equipped. The
 * lemure reborn from a slain humanoid is narrative. A melee or bow record's attack is unchanged; a
 * DMG firearm record (Hellfire Revolver, Laser Pistol and the rest) loads its base firearm's
 * enricher with the light added (`withFirearm`), so it keeps its magazine and Reload activities.
 * The family's generic root record imports as an ammunition consumable, whose effects dnd5e never
 * suppresses for being unequipped, so its light is a disabled effect to enable while wielded.
 */
export default class HellfireWeapon extends DDBEnricherData {

  /** The hellfire light, a transfer effect on the weapon; `manual` starts it disabled. */
  static lightEffect(manual = false): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    return {
      name: "Hellfire Weapon: Light",
      options: {
        transfer: true,
        disabled: manual,
        durationSeconds: null,
        expiry: null,
        description: manual
          ? "Veins of hellfire shed dim light in a 5-foot radius. Enable this effect while you wield the weapon."
          : "Veins of hellfire shed dim light in a 5-foot radius.",
      },
      tokenChanges: [
        helper.upgradeChange(5, 20, "token.light.dim"),
        helper.overrideChange("#ff4500", 20, "token.light.color"),
        helper.overrideChange("0.4", 20, "token.light.alpha"),
        helper.overrideChange("torch", 20, "token.light.animation.type"),
      ],
    };
  }

  /** The base firearm's enricher with the hellfire light added to its effects. */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class HellfireFirearm extends Base {

      override get effects(): IDDBEffectHint[] {
        return [...super.effects, HellfireWeapon.lightEffect()];
      }

    };
  }

  override get effects(): IDDBEffectHint[] {
    return [HellfireWeapon.lightEffect((this.ddbParser as DDBItem | undefined)?.parsingType !== "weapon")];
  }

}
