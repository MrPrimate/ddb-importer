import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

const AURA = { bestFormula: "@prof", overrideName: "Aura of the Sentinel" };

export default class AuraOfTheSentinel extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Aura",
      targetType: "ally",
      activationType: "special",
      data: {
        target: targetPatch({
          template: templatePatch({ contiguous: false, type: "radius", size: `@scale.${this.subclassIdentifier("Oath of the Watchers")}.aura-of-the-sentinel`, units: "ft" }),
        }),
        behaviors: [
          DDBEnricherData.BehaviorHelper.applyEffect({
            effects: this.data.name,
            auraeffectsNever: true,
          }),
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        noCreate: true,
        standalone: true,
        originReplacement: true,
        auraeffectsNever: true,
        name: this.data.name,
        data: { flags: { ddbimporter: { aura: { ...AURA } } } },
      },
      {
        options: {
          transfer: true,
        },
        noCreate: true,
        auraeffectsOnly: true,
        daeStackable: "noneNameOnly",
        auraeffects: {
          ...AURA,
          applyToSelf: true,
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: true,
          distanceFormula: `@scale.${this.subclassIdentifier("Oath of the Watchers")}.aura-of-the-sentinel`,
          disposition: 1,
          evaluatePreApply: true,
          script: `!sourceToken.actor.statuses.has("incapacitated")`,
        },
      },
    ];

  }
}
