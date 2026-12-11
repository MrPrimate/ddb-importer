import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Planescape Planar Wanderer. Planar Adaptation's resistance is DDB's modifier. DDB's two actions,
 * routed here by name, both spent the feat's single use and targeted a creature. Portal Cracker has
 * no use limit (a failed attempt only bars that portal until a Long Rest): it is a free DC 20
 * Intelligence (Arcana) check, with the 3d8 psychic damage of a failure as DDB's damage activity,
 * which you take yourself. Portal Sense keeps the once per Long Rest use and detects portals within
 * 30 feet of you.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class PlanarWanderer extends Generic {

  static PORTAL_CRACKER = "Planar Wanderer: Portal Cracker";

  static PORTAL_SENSE = "Planar Wanderer: Portal Sense";

  get isCracker(): boolean {
    return this.name === PlanarWanderer.PORTAL_CRACKER;
  }

  override get activity(): IDDBActivityData | null {
    if (this.isCracker) {
      return {
        name: PlanarWanderer.PORTAL_CRACKER,
        // the Arcana check spends the action; this only resolves its failure
        activationType: "special",
        activationCondition: "You fail the DC 20 Intelligence (Arcana) check to force a portal within 5 feet",
        targetType: "self",
        rangeSelf: true,
        noConsumeTargets: true,
      };
    }
    if (this.name === PlanarWanderer.PORTAL_SENSE) {
      return {
        name: PlanarWanderer.PORTAL_SENSE,
        activationType: "action",
        targetType: "self",
        data: {
          range: rangePatch({ units: "ft", value: "30" }),
        },
      };
    }
    return null;
  }

  // Generic builds DDB's action-matched activities; the Arcana check adds to them, on the feat so it
  // comes after both actions and their merged activity ids keep their order
  override get addToDefaultAdditionalActivities(): boolean {
    return !this.isAction;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Portal Cracker: Arcana Check",
          type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        },
        build: {
          generateActivation: true,
          generateCheck: true,
          generateTarget: true,
          generateRange: true,
          checkOverride: {
            associated: ["arc"],
            ability: "int",
            dc: { calculation: "", formula: "20" },
          },
          activationOverride: { type: "action", value: 1, condition: "Concentrate on a portal you're aware of within 5 feet" },
          targetOverride: targetPatch({ type: "self" }),
          rangeOverride: rangePatch({ units: "self" }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
    ];
  }

}
