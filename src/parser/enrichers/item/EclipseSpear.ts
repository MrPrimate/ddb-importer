import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { setItemCastDetails } from "./_ItemActivities";
import { bonusActivation } from "../data/ActivityShapes";

/**
 * Eclipse Spear (The Griffon's Saddlebag: Book Two): in moonlight it sheds bright light 15 feet and
 * dim light 15 more (a disabled light to enable in moonlight); its attacks ignore the Disadvantage of
 * magical darkness (text) and deal piercing or slashing damage, your choice. Once per dusk a bonus
 * action casts branding smite from it while you hold it.
 */
export default class EclipseSpear extends WeaponProperties {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Eclipse Spear: Moonlight",
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "In moonlight the spear sheds bright light in a 15-foot radius and dim light for an additional 15 feet. Enable this effect while it is in moonlight.",
        },
        tokenChanges: [
          helper.upgradeChange(15, 20, "token.light.bright"),
          helper.upgradeChange(30, 20, "token.light.dim"),
          helper.overrideChange("#c9d8ff", 20, "token.light.color"),
          helper.overrideChange("0.3", 20, "token.light.alpha"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        // DDB records the spear's damage as slashing; the text offers piercing or slashing
        if (enricher.data.type === "weapon") {
          foundry.utils.setProperty(enricher.data, "system.damage.base.types", ["piercing", "slashing"]);
        }
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Branding Smite": {
        activation: bonusActivation("While holding the spear"),
      },
    });
  }

}
