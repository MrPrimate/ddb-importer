import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import utils from "../../../lib/Utils";
import { itemFeature, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Frostburn Spear (The Griffon's Saddlebag: Book Two): a returning spear that, held, is covered in ice
 * and sheds bright light 20 feet and dim 20 more. A hit deals an extra 1d6 cold, and you resist fire.
 * A bonus action and the command word swap the ice for flames (or back): the extra damage becomes
 * fire and you resist cold instead. Each form is a transfer effect carrying its resistance and a
 * damage rule for the spear's own rolls (Ice on, Flames off: swap which is enabled), in place of DDB's
 * two "Restriction:" attacks. Once per dawn an action casts fire shield from it (DDB's cast) on any
 * creature you can see within 30 feet.
 */
export default class FrostburnSpear extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Ice or Flames", {
        activationType: "bonus",
        condition: "Speak the command word: the ice melts and flames replace it, or the flames go out and the ice regrows. Swap which of the Ice and Flames effects is enabled. The form lasts until you drop or stow the spear; the ice regrows when you next hold it, so enable Ice again then",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const form = (name: string, damageType: string, resist: string, disabled: boolean, description: string): IDDBEffectHint => ({
      name: `Frostburn Spear: ${name}`,
      changes: [
        helper.unsignedAddChange(resist, 20, "system.traits.dr.value"),
        helper.ruleBonusChange("damage", `1d6[${damageType}]`, { conditions: [helper.WEAPON_ATTACK_FILTER, this.selfIdentifierFilter] }),
      ],
      options: { transfer: true, disabled, durationSeconds: null, expiry: null, description },
    });
    return [
      form("Ice", "cold", "fire", false, "Covered in ice: a hit with the spear deals an extra 1d6 cold damage, and you have resistance to fire damage."),
      form("Flames", "fire", "cold", true, "Wreathed in flames: a hit with the spear deals an extra 1d6 fire damage, and you have resistance to cold damage. Enable this effect, and disable Ice, when you speak the command word."),
      {
        name: "Frostburn Spear: Glow",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "While held, the spear sheds bright light in a 20-foot radius and dim light for an additional 20 feet." },
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
          helper.overrideChange("#bfe6ff", 20, "token.light.color"),
          helper.overrideChange("0.3", 20, "token.light.alpha"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "ret");
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Fire Shield": {
        activation: actionActivation("While holding the spear: this version targets any creature you can see within range"),
        range: feetRange("30"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
      },
    });
  }

}
