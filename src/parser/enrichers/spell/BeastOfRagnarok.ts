import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/** The d12 table of the damage type the caster stays Vulnerable to, in the spell's order. */
const VULNERABILITIES = ["acid", "bludgeoning", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];

/**
 * The cast rolls the d12 for the one damage type the caster is not Immune to (and is Vulnerable
 * to), and offers one effect per result (midi asks for one): Immunity to every other type (Cold,
 * which the table leaves out, included), Advantage on d20 Tests, and Disadvantage on attacks
 * against the caster (midi and AC5e grants flags). The darkened, snowy mile-wide Sphere and the
 * Advantage on saves against conditions are text; DDB's 1-mile template is dropped.
 */
export default class BeastOfRagnarok extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: { override: true, affects: { type: "self" }, template: {} },
        roll: activityRoll({ formula: "1d12", name: "Vulnerable Damage Type (d12 table)" }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return VULNERABILITIES.map((type, index): IDDBEffectHint => ({
      name: `Beast of Ragnarok: ${index + 1}. ${utils.capitalize(type)}`,
      activityMatch: "Cast",
      options: {
        description: `You have Vulnerability to ${utils.capitalize(type)} damage and Immunity to every other damage type. You have Advantage on all d20 Tests and on saving throws to resist or end conditions, and attack rolls against you have Disadvantage. Within the spell's 1-mile Sphere of Dim Light and falling snow, you see clearly and ignore its Difficult Terrain.`,
      },
      changes: [
        ...DDBEnricherData.allDamageTypes([type]).map((immune) => DDBEnricherData.ChangeHelper.damageImmunityChange(immune)),
        DDBEnricherData.ChangeHelper.damageVulnerabilityChange(type),
        DDBEnricherData.ChangeHelper.ruleAdvantageChange("d20"),
      ],
      midiChanges: [
        DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
      ],
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
      ],
    }));
  }

}
