import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Headhunter's Bullseye Lantern (The Griffon's Saddlebag: Book Two): a red bullseye lantern lit by
 * its own magic (bright 60 feet, dim 60 more: a light effect the Light utility applies). Once per
 * dawn a bonus action bursts its light: each hostile creature in the bright cone makes a DC 13
 * Dexterity save or is marked for 1 minute (DDB's save, which applies the Marked effect): it sheds
 * dim light in 10 feet, can't benefit from being invisible, and attacks with Disadvantage against it
 * are made normally by attackers who can see it (text).
 */
export default class HeadhuntersBullseyeLantern extends DDBEnricherData {

  static BURST = "Marking Burst";

  override get activity(): IDDBActivityData {
    return {
      name: HeadhuntersBullseyeLantern.BURST,
      data: {
        target: targetPatch({
          type: "enemy",
          count: "",
          choice: false,
          special: "Each hostile creature within the lantern's bright light",
          template: templatePatch({ count: "", contiguous: false, type: "cone", size: "60", units: "ft" }),
          override: true,
        }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Light", {
        condition: "The lantern magically creates its own brilliant red light: bright light in a 60-foot cone and dim light for an additional 60 feet",
        effects: true,
        duration: permanentDuration(),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Headhunter's Lantern Light",
        activityMatch: "Light",
        // the lantern's light lasts until it is put out, not the burst's minute
        options: { transfer: false, durationSeconds: null, expiry: null },
        changes: [
          helper.upgradeChange("120", 20, "token.light.dim"),
          helper.upgradeChange("60", 20, "token.light.bright"),
          helper.overrideChange("#c41e1e", 20, "token.light.color"),
          helper.overrideChange("0.4", 20, "token.light.alpha"),
          // a 5e cone is as wide as it is long
          helper.overrideChange("53", 20, "token.light.angle"),
        ],
      },
      {
        name: "Marked",
        activityMatch: HeadhuntersBullseyeLantern.BURST,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Marked by the headhunter's lantern: you shed dim light in a 10-foot radius and can't benefit from being invisible. Any attack roll made with Disadvantage against you is made normally instead, provided the attacker can see you.",
        },
        changes: [
          helper.upgradeChange("10", 20, "token.light.dim"),
          helper.overrideChange("#c41e1e", 20, "token.light.color"),
          helper.overrideChange("0.3", 20, "token.light.alpha"),
        ],
        // a normal roll rather than noDisadvantage, which would leave a cancelled Advantage standing.
        // The standalone hasTransitDisadvantage segment is checked after AC5e collects its own
        // Disadvantage sources; hasDisadvantage in a condition is read before them, so never matches
        ac5eChanges: [helper.ac5eChange("enforceMode=normal; hasTransitDisadvantage; canSee; name=Marked", 20, "flags.automated-conditions-5e.grants.attack.info")],
      },
    ];
  }

}
