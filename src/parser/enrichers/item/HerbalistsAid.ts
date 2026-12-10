import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Herbalist's Aid (Obojima: Tales from the Tall Grass): for the next hour, a +3 bonus to ability
 * checks made to locate an ingredient. DDB's effect added +3 to every ability check; here it is an
 * AC5e opt-in, and without AC5e the effect only describes the bonus (dnd5e enables any effect an
 * activity applies, so a disabled toggle would arrive switched on).
 */
export default class HerbalistsAid extends DDBEnricherData {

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
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Herbalist's Aid";
    return [
      {
        name,
        ac5eChanges: [helper.ac5eChange(`bonus=3; optin; name=${name}; description=A check to locate an ingredient`, 20, "flags.automated-conditions-5e.check.bonus")],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "A +3 bonus to ability checks made to locate an ingredient.",
        },
      },
    ];
  }

}
