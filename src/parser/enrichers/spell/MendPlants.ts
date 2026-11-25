import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The cantrip has four uses. DDB built one healing activity over a 5-foot cube. The temporary hit
 * points go to one touched plant or plant creature with no area. Mending and growing are a
 * description-only utility. The flourishing cube has two activities for its two forms: concealing
 * foliage (no automation), and overgrowth that places difficult terrain.
 */
export default class MendPlants extends DDBEnricherData {

  static CUBE: I5eActivityTarget = {
    override: true,
    affects: { count: "", type: "", choice: false, special: "" },
    template: { count: "1", contiguous: false, type: "cube", size: "5", width: "", height: "", units: "ft" },
  };

  override get activity(): IDDBActivityData {
    return {
      name: "Temporary Hit Points",
      noTemplate: true,
      data: {
        sort: 1,
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "A living plant or plant creature you touch" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  utility(name: string, sort: number, target: I5eActivityTarget, behaviors: I5eActivityBehavior[] = []): IDDBAdditionalActivity {
    return slotFreeActivity({
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activation: { type: "action", value: 1, condition: "" },
      target,
      build: { generateDamage: false, generateHealing: false },
      overrides: { data: { sort, ...(behaviors.length > 0 ? { behaviors } : {}) } },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.utility("Mend or Grow", 2, {
        override: true,
        affects: { count: "1", type: "", choice: false, special: "A living plant, defoliated plant or seed you touch" },
        template: {},
      }),
      this.utility("Flourish (Concealing)", 3, MendPlants.CUBE),
      this.utility("Flourish (Difficult Terrain)", 4, MendPlants.CUBE, [
        DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["plants"] }),
      ]),
    ];
  }

}
