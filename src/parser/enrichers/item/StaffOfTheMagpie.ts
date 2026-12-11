import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, offMidiHitPath } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Staff of the Magpie (The Griffon's Saddlebag: Book One, attunement by a spellcaster): 10 charges, 1d6 + 4
 * back at dawn, casting fly (3) or locate object (2) (DDB's casts). Its +1 to Wisdom (Perception) checks
 * applies only to searching for treasure or a specific item, so DDB's always-on bonus is a disabled toggle.
 * Expending the last charge calls for a d20, a 1 making it a nonmagical quarterstaff (Last Charge).
 */
export default class StaffOfTheMagpie extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      offMidiHitPath(itemFeature("Last Charge", {
        condition: "You expend the staff's last charge: on a 1, the magpie springs to life and flies away, leaving a nonmagical quarterstaff",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Staff of the Magpie: Treasure Seeker",
      changes: [DDBEnricherData.ChangeHelper.addChange("1", 20, "system.skills.prc.roll.bonus")],
      options: {
        transfer: true,
        disabled: true,
        description: "+1 bonus to Wisdom (Perception) checks to search for treasure or a specific item. Enable this effect for such a check.",
      },
    }];
  }

}
