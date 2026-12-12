import DDBEnricherData from "../data/DDBEnricherData";
import { castPlacer, emanation } from "./_SpellRegions";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { bonusActivation, damagePatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

const RADIUS = "20 + 5 * @scaling.increase";

/**
 * The area within 20 feet is difficult terrain only for creatures made of or armoured in ferrous
 * metal, which no region filter can test: it slows enemies, and the behavior is there to switch
 * off for one that wears none. DDB records the area as a sphere, which would stay where it was
 * cast, so it is restated as an emanation, 5 feet wider per slot level above 2nd. The pulse is
 * one chosen creature's save, made as the spell is cast and as a Bonus Action after.
 */
export default class ArcanomagneticRepulsion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return castPlacer([DDBEnricherData.BehaviorHelper.difficultTerrain()], { target: emanation(RADIUS, "enemy") });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Magnetic Pulse",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: bonusActivation("Also as the spell is cast; one Huge or smaller creature slowed by the terrain"),
        target: targetPatch({ type: "enemy", count: "1", template: templatePatch(), override: true }),
        build: {
          generateRange: true,
          generateSave: true,
          generateDamage: true,
          rangeOverride: rangePatch({ units: "ft", value: RADIUS, override: true }),
        },
        overrides: {
          noTemplate: true,
          data: { damage: damagePatch({ onSave: "none" }) },
        },
      }),
    ];
  }

}
