import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation, activityRoll } from "../../data/ActivityShapes";

/**
 * The 2014 stirge's hit attaches it, and from then on the target loses hit points at the start of
 * each of the stirge's turns. Hit point loss is not damage: a damage roll on this weapon would take
 * its piercing type (dnd5e gives an untyped part the weapon's base type) and spend temporary hit
 * points, so the loss is a plain roll the GM subtracts from the target's hit points.
 */
export default class BloodDrain extends _MonsterFeatureSupport {
  get loss(): string | null {
    const match = this.text.match(
      /at the start of each of the [\w ]+?'s turns, the target loses (\d+)(?:\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\))? hit points/i,
    );
    return match ? match[2] ?? match[1] : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const loss = this.loss;
    if (!loss) return [];
    return [
      this.extra("Blood Loss", "ddbBloodLoss0001", "utility", {
        generateRoll: true,
        rollOverride: activityRoll({ formula: loss, name: "Hit Point Loss" }),
        activationOverride: activityActivation({
          type: "turnStart",
          condition: "Start of the stirge's turn, while attached. Subtract the roll from the target's current hit points (not temporary hit points; resistance does not apply).",
        }),
      }),
    ];
  }
}
