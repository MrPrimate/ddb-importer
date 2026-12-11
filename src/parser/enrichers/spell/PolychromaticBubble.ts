import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, activityTarget, durationPatch, targetPatch } from "../data/ActivityShapes";

/**
 * Creating the bubble around a Large or smaller creature or object (one more bubble per slot level
 * above 4th) applies a tracker for whatever is trapped inside. The charm save is a slot-free
 * activity for a creature inside at the start of its turn, or one outside that attacks the bubble;
 * a failure charms it until the start of its next turn.
 */
export default class PolychromaticBubble extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Create Bubble",
      data: {
        target: activityTarget({
          type: "creatureOrObject",
          count: "@item.level - 3",
          special: "Large or smaller",
          prompt: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateSave: true,
          generateTarget: true,
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
            override: true,
          }),
          generateRange: true,
          generateActivation: true,
          generateEffects: true,
          noSpellslot: true,
          saveOverride: activitySave({
            ability: ["wis"],
            calculation: "spellcasting",
          }),
          activationOverride: {
            type: "special",
            value: null,
            condition: "A creature inside at the start of its turn, or outside when it targets the bubble with an attack",
          },
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Polychromatic Bubble",
        activityMatch: "Create Bubble",
        options: {
          durationSeconds: 60,
          description: "Trapped in a 5-foot-radius bubble (10 hit points, AC equal to the caster's spell save DC) that rises 10 feet at the start of each of the caster's turns, up to 30 feet. You can't see or hear anything outside it.",
        },
      },
      {
        name: "Polychromatic Bubble: Charmed",
        activityMatch: "Save",
        options: {
          expiry: "targetStart",
          description: "Charmed by the caster and the bubble until the start of your next turn.",
        },
        statuses: ["Charmed"],
      },
    ];
  }

}
