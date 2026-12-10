import DDBEnricherData from "../data/DDBEnricherData";
import SystemHelpers from "../../../lib/SystemHelpers";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Badge of the Watch (Waterdeep: Dragon Heist): +2 AC while worn if you aren't using a shield, gated
 * on no equipped shield. DDB's +2 AC modifier carries that restriction, which the generic AC parse
 * does not take, so it is rebuilt here. dnd5e 6.1 gathers the shield before effects apply; on 6.0 it
 * is unknown then, so there the effect starts disabled, to enable while you use no shield.
 * The vanishing badge and the Open Lord's tracking stay in the description utility.
 */
export default class BadgeOfTheWatch extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      overrideActivation: true,
      noTemplate: true,
      rangeSelf: true,
      data: { duration: activityDuration({ units: "" }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const change = DDBEnricherData.ChangeHelper.unsignedAddChange("2", 18, "system.attributes.ac.bonus");
    change.conditions = DDBEnricherData.ChangeHelper.conditions({ k: "attributes.ac.equippedShield", o: "empty", v: true });
    const gated = SystemHelpers.dnd5eAtLeast("6.1.0");
    return [{
      name: "Badge of the Watch",
      options: {
        transfer: true,
        disabled: !gated,
        durationSeconds: null,
        expiry: null,
        description: gated
          ? "+2 bonus to AC while you aren't using a shield."
          : "+2 bonus to AC while you aren't using a shield. Enable this effect while you use no shield.",
      },
      changes: [change],
    }];
  }

}
