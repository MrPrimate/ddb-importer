import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Shield of the Cavalier: Forceful Bash (2d6 force, knocks prone) and the once-per-dawn Protective Field reaction.
 */
export default class ShieldOfTheCavalier extends DDBEnricherData {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Forceful Bash",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: activityActivation({ type: "action" }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
          }),
        },
        overrides: {
          rangeType: "ft",
          rangeValue: 5,
          data: { attack: {  }, damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["force"] })] }) },
        },
      },
      {
        init: {
          name: "Protective Field",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateUtility: true,
          generateConsumption: true,
          activationOverride: activityActivation({
            type: "reaction",
            condition: "When a creature within 5 feet is hit by an attack",
          }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
            template: templatePatch({ count: "", type: "radius", size: "5", width: "", units: "ft" }),
          }),
        },
        overrides: {
          rangeType: "ft",
          rangeValue: 5,
          addItemConsume: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Knocked Down",
        activityMatch: "Forceful Bash",
        statuses: ["Prone"],
        options: {
          transfer: false,
        },
      },
    ];
  }

}
