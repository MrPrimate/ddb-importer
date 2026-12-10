import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Grappling Gun (Grim Hollow): shoots a Grappling Hook on a rope up to 150 feet, catching on a DC 10
 * Dexterity (Acrobatics) check; as a Reaction while falling it stops the fall on the same check. The
 * gun is not spent.
 */
export default class GrapplingGun extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Shoot the Hook",
      noConsumeTargets: true,
      targetType: "self",
      noTemplate: true,
      activationType: "action",
      activationCondition: "The hook catches on a success",
      data: {
        range: { value: "150", units: "ft", special: "", override: true },
        check: { ability: "dex", associated: ["acr"], dc: { calculation: "", formula: "10" } },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Stop Your Fall", {
        ability: "dex",
        skill: "acr",
        dc: "10",
        activationType: "reaction",
        self: true,
        condition: "You are falling, near a surface the hook can attach to: on a success you stop falling",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: { max: "", spent: 0, recovery: [] } } } };
  }

}
