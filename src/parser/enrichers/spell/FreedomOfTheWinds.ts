import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { rangePatch } from "../data/ActivityShapes";

/**
 * The cast grants a 60 ft flying speed and, under AC5e, Advantage on the initial save against an
 * effect that would restrain or paralyze (AC5e reads the triggering activity's statuses). A roll
 * has no grapple context, so the Advantage on checks to avoid a grapple is an AC5e opt-in on
 * Athletics and Acrobatics. The reaction teleport is a slot-free activity; the spell ending
 * afterwards is left to the caster.
 */
export default class FreedomOfTheWinds extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetSelf: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Teleport",
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activation: {
          type: "reaction",
          value: 1,
          condition: "You are targeted by a spell or attack; the spell then ends",
        },
        target: {
          prompt: false,
          affects: {
            count: "1",
            type: "self",
          },
          template: {},
        },
        build: {
          generateAttack: false,
          generateDamage: false,
          generateRange: true,
          generateSave: false,
          rangeOverride: rangePatch({ units: "ft", value: "60", special: "" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Freedom of the Winds",
        activityMatch: "Cast",
        options: {
          durationSeconds: 600,
          description: "You have Advantage on ability checks to avoid being Grappled.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "riderStatuses.restrained || riderStatuses.paralyzed",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Freedom of the Winds: Grapple; description=To avoid being grappled.; skill.ath || skill.acr",
            20,
            "flags.automated-conditions-5e.skill.advantage",
          ),
        ],
      },
    ];
  }

}
