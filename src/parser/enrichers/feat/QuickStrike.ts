import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Grim Hollow Flurry, the "Quick Strike" DDB action: once on each of your turns, forgo Advantage on
 * an attack to make another attack with the same weapon against a creature within 5 feet of the
 * target. DDB's per-turn use arrives with no recovery, so it is given one each turn. Resolution of
 * the Syndicate has an unrelated "Quick Strike" action (first-turn bonus damage), so everything here
 * is gated on the action belonging to Flurry.
 */
export default class QuickStrike extends DDBEnricherData {

  get isFlurry(): boolean {
    const componentId = foundry.utils.getProperty(this.ddbParser, "ddbDefinition.componentId");
    const feats = this.ddbParser.ddbData?.character?.feats ?? [];
    return feats.some((feat) => feat.definition?.id === componentId && feat.definition?.name === "Flurry");
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isFlurry) return null;
    return {
      activationType: "special",
      activationCondition: "Once per turn, an attack with Advantage: forgo it to attack a different creature within 5 feet of the target",
      targetType: "creature",
    };
  }

  override get override(): IDDBOverrideData | null {
    if (!this.isFlurry) return null;
    return {
      uses: limitedUses({ max: "1", spent: null, period: "turn" }),
    };
  }

}
