import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class WallOfLight extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Wall",
      splitDamage: true,
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnEnd"],
            activityName: "Turn End Damage",
          }),
        ],
        target: targetPatch({
          template: templatePatch({ type: "wall", size: "60", width: "5", height: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn End Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activationPatch({ type: "special", condition: "Ends turn in Light" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateDamage: true,
          partialDamageParts: [0],
          noeffect: true,
        },
      }),
      slotFreeActivity({
        name: "Beam of Radiance Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("Hit or miss, the wall's length drops by 10 feet; at 0 feet the spell ends"),
        target: targetPatch({
          type: "creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateAttack: true,
          generateDamage: true,
          partialDamageParts: [0],
          noeffect: true,
          // the beam starts at the wall, so its 60 feet are not measured from the caster
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", special: "A creature within 60 feet of the wall" }),
        },
      }),
      repeatSave("con", "At the end of each of a Blinded creature's turns; a success ends the blindness on it"),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      noTemplate: true,
      data: {
        "system.range": {
          units: "",
        },
      },
    };
  }

  // the parser's own Blinded effect is linked to every activity and lasts the spell's 10 minutes
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Wall of Light: Blinded",
      statuses: ["blinded"],
      options: {
        durationSeconds: 60,
      },
      activityMatch: "Place Wall",
    }];
  }

}
