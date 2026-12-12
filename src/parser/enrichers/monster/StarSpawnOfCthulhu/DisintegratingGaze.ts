import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * Disintegrating Gaze: a failed save turns the target into a misty cloud for 1 minute, whose only
 * movement is a 10 foot flying speed. The cloud repeats the save at the end of each of its turns,
 * taking the later necrotic damage on a failure, so that roll is a cost-free Repeat Save and the gaze
 * itself rolls the first failure's damage. Ending the cloud on a success is by hand.
 */
export default class DisintegratingGaze extends _MonsterFeatureSupport {

  get laterDamage(): I5eDamagePart | null {
    const later = (/\brepeat the saving throw\b[^.]*?\btaking \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) (\w+) damage\b/i).exec(this.text);
    return later ? this.damage(later[1], later[2].toLowerCase()) : null;
  }

  get firstDamage(): I5eDamagePart | null {
    const first = (/\bor take \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) (\w+) damage\b/i).exec(this.text);
    return first ? this.damage(first[1], first[2].toLowerCase()) : null;
  }

  override get activity(): IDDBActivityData | null {
    const first = this.firstDamage;
    if (!first) return null;
    return { data: { damage: damagePatch({ parts: [first] }) } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const later = this.laterDamage;
    const save = this.save();
    if (!later || !save) return [];
    return [
      this.extra("Repeat Save", "ddbDisintegRepSv", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        generateSave: true,
        saveOverride: save,
        generateDamage: true,
        damageParts: [later],
        // only a failure deals the damage; a success ends the effect
        onSave: "none",
        activationOverride: specialActivation("At the end of each of the misty cloud's turns. On a success remove Misty Cloud."),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Misty Cloud",
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: 60,
          description: "Transformed into a misty cloud: its only movement is a flying speed of 10 feet, and it can enter and occupy another creature's space. It can't talk, attack, cast spells or manipulate objects, and what it carries can't be dropped or used. Repeat the save at the end of each turn.",
        },
        changes: [
          ...["walk", "burrow", "climb", "swim"].map((mode) => C.overrideChange("0", 50, `system.attributes.movement.speeds.${mode}`)),
          C.overrideChange("10", 50, "system.attributes.movement.speeds.fly"),
        ],
      },
    ];
  }

}
