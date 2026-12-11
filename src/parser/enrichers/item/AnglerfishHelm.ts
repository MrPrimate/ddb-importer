import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Anglerfish Helm (Obojima: Tales from the Tall Grass): the helmet's antenna sheds bright light in a
 * 20-foot radius and dim light for 20 feet more, a free toggle applying the light (the parse put a
 * 20-foot area on the activity). DDB's Charm Person cast at 3rd level spends the helm's dawn use. The
 * doubled Water Breathing duration is by hand.
 */
export default class AnglerfishHelm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Light the Antenna",
      activationType: "special",
      activationCondition: "While wearing the helmet; Water Breathing cast on you lasts twice as long",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you put the light out"),
        range: selfRange(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Antenna Light",
        activityMatch: "Light the Antenna",
        options: { transfer: false, durationSeconds: null, description: "Bright light in a 20-foot radius and dim light for an additional 20 feet." },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "token.light.dim"),
        ],
      },
    ];
  }

}
