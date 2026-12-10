import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Sabalites longirhachis Fruits (Dr Dhrolin's Dictionary of Dinosaurs): eating them gives Advantage
 * on Intelligence saves for 24 hours (and a few minutes of nausea, described). DDB's parse had a
 * blank-length duration and no effect.
 */
export default class SabalitesLongirhachisFruits extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Eat the Fruits",
      data: { duration: activityDuration({ units: "hour", value: "24" }) } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Synaptic Regulator",
      options: { transfer: false, durationSeconds: 86400, description: "Advantage on Intelligence saving throws. Nauseous for a few minutes after eating." },
      changes: [DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("int")],
    }];
  }

}
