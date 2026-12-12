import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, litWeaponEnchantment, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, equipmentRestrictions, selfEnchant, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ghost Lantern (Tomb of Annihilation): while held, a bonus action has the spirit shed bright light
 * in a 30-foot radius and dim light for 30 feet more, and an action sends it out as mage hand (a
 * cast, DDB's item spell or the one read from the description). If you fall unconscious within 10 feet of it, the
 * spirit stabilizes you (the Stable status, applied from that activity's card).
 *
 * The light is a self enchantment on the lantern, which dnd5e removes on the next use (renamed
 * "Dim the Lantern" while lit); its token light rides along as a transferring effect, so it lights
 * whoever carries the lantern and goes with it.
 */
export default class GhostLantern extends DDBEnricherData {

  static LIGHT = "Light";

  static STABILIZE = "Spirit Stabilizes You";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: GhostLantern.LIGHT,
      activationType: "bonus",
      activationCondition: "While holding the lantern",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        enchant: selfEnchant(),
        restrictions: equipmentRestrictions({ allowMagical: true }),
        duration: specialDuration("Until you command the spirit to stop"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GhostLantern.STABILIZE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "When you fall unconscious within 10 feet of the lantern: the spirit magically stabilizes you",
        noeffect: false,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...litWeaponEnchantment({
        name: "Ghost Lantern: Lit",
        activity: GhostLantern.LIGHT,
        endName: "Dim the Lantern",
        changes: [],
        light: { bright: 30, dim: 60, color: "#c9e8ff", animation: "ghost" },
        description: "The spirit sheds bright light in a 30-foot radius and dim light for an additional 30 feet.",
      }),
      {
        name: "Stabilized",
        activityMatch: GhostLantern.STABILIZE,
        statuses: ["Stable"],
        options: { transfer: false, durationSeconds: null },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Mage Hand": { activation: actionActivation("While holding the lantern; the spirit returns when the spell ends") },
    });
  }

}
