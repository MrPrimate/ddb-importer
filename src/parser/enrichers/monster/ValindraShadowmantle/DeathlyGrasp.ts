import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * "First Failure: 39 (6d12) Force damage and the target has the Restrained condition and repeats the
 * save at the end of each of its turns, ending the effect on itself on a success ... Subsequent
 * Failures: 39 (6d12) Necrotic damage, and Valindra gains 20 Temporary Hit Points": the parser reads
 * one damage type from a staged save, so the first save rolls the Force and links the Restrained,
 * and a cost-free Repeat Save on the Restrained creature's turn rolls the Necrotic. The parser's
 * heal gives Valindra the temporary Hit Points on those later failures.
 */
export default class DeathlyGrasp extends _MonsterFeatureSupport {

  get stages(): { first: I5eDamagePart; later: I5eDamagePart } | null {
    const damage = /\b(?:First Failure|Subsequent Failures): \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) (\w+) damage\b/i;
    const [, firstText, laterText] = this.text.split(/\b(?:First Failure|Subsequent Failures):/i);
    const first = firstText ? damage.exec(`First Failure:${firstText}`) : null;
    const later = laterText ? damage.exec(`Subsequent Failures:${laterText}`) : null;
    if (!first || !later) return null;
    return {
      first: this.damage(first[1], first[2].toLowerCase()),
      later: this.damage(later[1], later[2].toLowerCase()),
    };
  }

  override get activity(): IDDBActivityData | null {
    const stages = this.stages;
    if (!stages) return null;
    return {
      // the parser's heal for the temporary Hit Points sits beside the save
      primaryOnly: true,
      data: { damage: damagePatch({ parts: [stages.first] }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const stages = this.stages;
    const save = this.save();
    if (!stages || !save) return [];
    return [
      this.extra("Repeat Save", "ddbRepeatSave001", "save", {
        generateSave: true,
        saveOverride: save,
        generateDamage: true,
        damageParts: [stages.later],
        // only a failure deals the damage; a success ends the effect
        onSave: "none",
        // rolled on the Restrained creature's turn, so not a turnEnd reminder on Valindra's
        activationOverride: specialActivation("At the end of each of the Restrained creature's turns. On a success remove the Restrained; on a failure use Heal for Valindra's temporary Hit Points."),
      }),
    ];
  }

}
