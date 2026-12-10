import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Paradise Plumage (Obojima: Tales from the Tall Grass): for 24 hours your plumage gives Advantage on
 * Charisma (Performance) checks made to distract or amaze: an AC5e opt-in in the roll dialog, the
 * description only without AC5e.
 */
export default class ParadisePlumage extends DDBEnricherData {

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
        duration: activityDuration({ units: "hour", value: "24" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Paradise Plumage",
        ac5eChanges: [
          helper.ac5eChange("optin; skill.prf; name=Paradise Plumage; description=A check made to distract or amaze", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: false, durationSeconds: 86400, description: "Striking plumage: Advantage on Charisma (Performance) checks made to distract or amaze." },
      },
    ];
  }

}
