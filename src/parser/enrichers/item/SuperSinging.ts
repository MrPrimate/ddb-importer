import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Super Singing (Obojima: Tales from the Tall Grass): for 1 hour you can only speak by singing, and
 * have Advantage on Charisma (Performance) checks using your voice: an AC5e opt-in in the roll dialog,
 * the description only without AC5e.
 */
export default class SuperSinging extends DDBEnricherData {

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
        name: "Super Singing",
        ac5eChanges: [
          helper.ac5eChange("optin; skill.prf; name=Super Singing; description=A check using your voice", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: "You can't speak without singing. Advantage on Charisma (Performance) checks using your voice." },
      },
    ];
  }

}
