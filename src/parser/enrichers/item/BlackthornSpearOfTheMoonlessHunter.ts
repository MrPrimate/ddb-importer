import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { dropAutoChanges, itemFeature } from "./_ItemActivities";
import { activityDuration, feetRange } from "../data/ActivityShapes";

/**
 * Blackthorn Spear of the Moonless Hunter (The Griffon's Saddlebag: Book Two), +2 (DDB's bonus).
 * While holding it, a bonus action assumes the hunter's spirit for up to 8 hours: Advantage on
 * Dexterity (Stealth) checks, darkvision 60 feet that sees through magical darkness, +10 feet of
 * walking speed, exhaustion ignored, no sleep or long rest, and a bonus action recall of the spear
 * within 60 feet. DDB grants the Stealth and speed always; they belong to the spirit. Releasing it
 * costs 1 exhaustion level per 2 hours (minimum 1), by hand.
 */
export default class BlackthornSpearOfTheMoonlessHunter extends WeaponProperties {

  static SPIRIT = "Assume the Spirit";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(BlackthornSpearOfTheMoonlessHunter.SPIRIT, {
        activationType: "bonus",
        condition: "While holding the spear; ends early if you release the spirit (bonus action) or are more than 60 feet from the spear for over 1 minute. Then gain 1 level of Exhaustion per 2 hours assumed (minimum 1)",
        duration: activityDuration({ units: "hour", value: "8" }),
        effects: true,
      }),
      itemFeature("Recall the Spear", {
        activationType: "bonus",
        condition: "While assuming the spirit: the spear flies to your empty hand or lands at your feet",
        range: feetRange("60"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Spirit of the Moonless Hunter",
        activityMatch: BlackthornSpearOfTheMoonlessHunter.SPIRIT,
        changes: [
          helper.addChange("1", 20, "system.skills.ste.roll.mode"),
          helper.upgradeChange("60", 20, "system.attributes.senses.ranges.darkvision"),
          helper.addChange("10", 20, "system.attributes.movement.speeds.walk"),
        ],
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "You ignore the effects of exhaustion, can't sleep or be put to sleep by magic, and can't take or benefit from a long rest. Advantage on Dexterity (Stealth) checks, you see normally in magical and nonmagical darkness within 60 feet, and your walking speed increases by 10 feet.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.skills.ste.roll.mode", "system.attributes.movement.speeds.walk"]);
      },
    };
  }

}
