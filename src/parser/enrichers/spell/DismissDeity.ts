import DDBEnricherData from "../data/DDBEnricherData";

/** DDB sent the cast with no target: one Bloodied Mythos or Deity creature the caster can see. */
export default class DismissDeity extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "A Bloodied Mythos or Deity creature you can see" },
          template: {},
        },
      },
    };
  }

}
