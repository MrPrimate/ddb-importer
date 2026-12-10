import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Pig Snout (Obojima: Tales from the Tall Grass): for 1 hour you have Advantage on Wisdom (Perception)
 * checks that rely on smell: an AC5e opt-in in the roll dialog, the description only without AC5e.
 */
export default class PigSnout extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Pig Snout",
        ac5eChanges: [
          helper.ac5eChange("optin; skill.prc; name=Pig Snout; description=A check that relies on smell", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: "A snuffling pig snout: Advantage on Wisdom (Perception) checks that rely on smell, and a great fondness for truffles." },
      },
    ];
  }

}
