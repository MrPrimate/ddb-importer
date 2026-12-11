import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Scuttling Lantern (Obojima: Tales from the Tall Grass): touched as an action it lights (bright light
 * in a 30-foot radius, dim light 30 feet beyond) or goes out. While lit, the one who lit it can command
 * it to move up to 20 feet once on each of their turns, or to follow within 10 feet; it goes out more
 * than 500 feet away. Light the Lantern applies the light to your token, for while it follows you (the
 * parse placed a 30-foot area); sending it off is by hand.
 */
export default class ScuttlingLantern extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Light the Lantern",
      activationCondition: "Touch the lantern; touch it again to snuff it out (delete the Scuttling Lantern effect). Once on each of your turns command it to move up to 20 feet, or to follow within 10 feet of you",
      noTemplate: true,
      data: {
        range: touchRange(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: specialDuration("Until you snuff it out, or it is more than 500 feet from you"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Scuttling Lantern",
        activityMatch: "Light the Lantern",
        options: {
          transfer: false,
          durationSeconds: null,
          description: "The lantern sheds bright light in a 30-foot radius and dim light for an additional 30 feet. This effect lights your token while the lantern follows you; delete it when you snuff the lantern out or send it away.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "token.light.dim"),
        ],
      },
    ];
  }

}
