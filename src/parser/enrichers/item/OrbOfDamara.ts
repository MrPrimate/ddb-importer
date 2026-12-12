import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacer, regionTrigger } from "../data/RegionBuilders";
import { activitySave, damagePatch, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The parser's primary save is the Dragon's Breath cone, which costs no charges (those pay for the
 * orb's spells). The Fear Aura is a 20-foot emanation toggled with a Magic action; its region
 * fires the Wisdom save against an enemy that starts its turn inside.
 */
export default class OrbOfDamara extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Dragon's Breath",
      targetType: "creature",
      activationType: "action",
      noConsumeTargets: true,
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: 6,
          denomination: 6,
          types: ["acid", "cold", "fire", "lightning", "poison"],
        }),
      ],
      data: {
        save: activitySave({ ability: ["dex"], dc: "18" }),
        damage: damagePatch({ onSave: "half" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "cone", size: "15", units: "ft" }),
          override: true,
        }),
        range: selfRange(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      regionPlacer("Fear Aura", {
        template: { type: "radius", size: "20" },
        affects: "enemy",
        activationCondition: "Enable the aura (it is suppressed while you are Incapacitated)",
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Fear Aura Save",
            excludeSelf: true,
          }),
        ],
      }),
      regionTrigger("Fear Aura Save", {
        affects: "enemy",
        condition: "An enemy starts its turn in the aura",
        save: { ability: ["wis"], dc: "18" },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frightened (Fear Aura)",
        activityMatch: "Fear Aura Save",
        statuses: ["Frightened"],
        options: {
          transfer: false,
          expiry: "targetStart",
          description: "Frightened until the start of its next turn. A creature that saves is immune to the aura for 24 hours.",
        },
      },
    ];
  }

}
