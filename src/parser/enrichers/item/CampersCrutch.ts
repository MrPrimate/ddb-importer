import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Camper's Crutch (The Griffon's Saddlebag: Book Two): a magic fire poker dealing bludgeoning or
 * piercing damage (your choice: both base damage types). Once per dusk, an action and the command
 * word set alight a pile of dry wood or another unattended flammable object it touches.
 */
export default class CampersCrutch extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const kindle = itemFeature("Kindle", {
      activationType: "action",
      charges: "1",
      condition: "Touch a pile of dry wood or another flammable object that isn't being worn or carried and speak the command word: it catches fire and slowly burns",
      range: activityRange({ units: "touch", value: "" }),
    });
    kindle.build = {
      ...kindle.build!,
      targetOverride: targetPatch({
        type: "object",
        count: "1",
        choice: false,
        template: templatePatch(),
        override: true,
      }),
    };
    return [kindle];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]),
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.types", ["bludgeoning", "piercing"]);
      },
    };
  }

}
