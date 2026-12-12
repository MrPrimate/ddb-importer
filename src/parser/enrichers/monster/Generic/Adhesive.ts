import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { descriptionPatch } from "../../data/ActivityShapes";

/** Source-guarded activities for Adhesive. */
export default class Adhesive extends _MonsterFeatureSupport {
  override get activity(): IDDBActivityData | null {
    if ((/grappled/i).test(this.text)) {
      return {
        name: "Adhere",
        activationType: "special",
        noConsumeTargets: true,
        // the release checks the parser reads from the same text keep their own names, so they do
        // not carry the Adhered effect they end
        primaryOnly: true,
        data: { description: descriptionPatch({ value: `<p>${this.text}</p>` }) },
      };
    }
    return null;
  }

  override get type(): IDDBActivityType | null {
    return this.activity ? "utility" : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.activity) {
      return [
        {
          name: "Adhered",
          statuses: ["Grappled"],
          activityMatch: "Adhere",
          options: { expiry: null, durationSeconds: null, description: this.text },
        },
      ];
    }
    return [];
  }
}
