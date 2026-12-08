import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Mounted Adept (the dullahan, Venger, the deathless rider, the valkyrie): "While mounted and
 * without the Incapacitated condition, the dullahan and its mount have Advantage on Dexterity
 * saving throws". Being mounted cannot be detected, so the rider's Dexterity save advantage is a
 * disabled toggle the GM enables while it rides. The mount's own advantage, redirecting attacks
 * and the deathless rider's attack advantage against smaller unmounted creatures are left to the GM.
 */
export default class MountedAdept extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bmounted\b[^.]*\badvantage on Dexterity saving throws\b/i).test(this.text)) return [];
    return [
      {
        name: `${this.name}: Mounted`,
        options: {
          transfer: true,
          disabled: true,
          description: `<p>Enable this effect while the creature is mounted and not Incapacitated.</p><p>${this.text}</p>`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("dex"),
        ],
      },
    ];
  }

}
