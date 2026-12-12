import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { activityActivation, damagePatch, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Planescape Baleful Scion. Grasp of Avarice is DDB's damage action, routed here by name: the
 * necrotic damage is 1d6 + your Proficiency Bonus (DDB's action leaves the bonus out), and you
 * regain as many Hit Points as the necrotic damage dealt. As Devouring Plague, the heal is its own
 * free activity whose amount is entered as the situational bonus, since dnd5e cannot pass the damage
 * dealt and a second roll would ignore resistance.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class BalefulScion extends Generic {

  static GRASP = "Baleful Scion: Grasp of Avarice";

  get isGrasp(): boolean {
    return this.name === BalefulScion.GRASP;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isGrasp) return null;
    return {
      name: BalefulScion.GRASP,
      activationType: "special",
      activationCondition: "Once per turn, you damage a creature you can see within 60 feet",
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@prof", types: ["necrotic"] })],
        }),
      },
    };
  }

  // Generic builds DDB's action-matched activities; the heal adds to them
  override get addToDefaultAdditionalActivities(): boolean {
    return this.isGrasp;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isGrasp) return [];
    return [
      {
        init: {
          name: "Grasp of Avarice: Regain Hit Points",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateHealing: true,
          generateConsumption: false,
          generateRange: true,
          rangeOverride: rangePatch({ units: "self" }),
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "Equal to the necrotic damage dealt (enter it as the situational bonus)",
          }),
          targetOverride: targetPatch({
            type: "self",
            override: true,
          }),
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
    ];
  }

}
