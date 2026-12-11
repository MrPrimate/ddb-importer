import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The pillar's save and damage are DDB's; a failure blinds until the start of the caster's next
 * turn (DDB's Blinded lasted the minute). Undead and oozes save with Disadvantage, by hand. The
 * pillar's sunlight is the caster's alone, as Holy Aura's light, so it comes from a slot-free self
 * activity that joins the spell's concentration and ends with it.
 */
export default class RadiantBeacon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Pillar of Light",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({ type: "special", value: 1, condition: "As part of casting Radiant Beacon" }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
        },
        overrides: {
          data: {
            flags: { ddbimporter: { joinConcentration: true } },
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Radiant Beacon: Blinded",
        activityMatch: "Cast",
        statuses: ["Blinded"],
        options: {
          expiry: "sourceStart",
          description: "Blinded until the start of the caster's next turn.",
        },
      },
      {
        name: "Radiant Beacon: Pillar of Light",
        activityMatch: "Pillar of Light",
        options: {
          durationSeconds: 60,
          description: "A pillar of sunlight shines around you and moves with you: Bright Light in a 10-foot radius and Dim Light for an additional 20 feet, visible up to 10 miles away outdoors at night or 5 miles during twilight.",
        },
        tokenChanges: [
          DDBEnricherData.ChangeHelper.tokenChange("token.light.bright", "upgrade", 10),
          DDBEnricherData.ChangeHelper.tokenChange("token.light.dim", "upgrade", 30),
          DDBEnricherData.ChangeHelper.tokenChange("token.light.color", "override", "#fff4c2"),
          DDBEnricherData.ChangeHelper.tokenChange("token.light.alpha", "override", 0.25),
        ],
      },
    ];
  }

}
