import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch, feetRange, specialActivation, targetPatch } from "../../data/ActivityShapes";

/**
 * Cloak of Swarms: a creature that starts its turn in the active cloud takes the piercing damage
 * outright and saves only against the poison damage and the Poisoned condition, so the piercing is
 * a damage roll of its own beside the save. Each creature rolls at the start of its own turn, so
 * both are single-creature rolls within 5 feet rather than the cloud's area. A disabled transfer
 * effect gives Akyishigal Disadvantage on Stealth checks while the cloak is active; the creature
 * type exclusions and the loss of flanking benefits against him are by hand.
 */
export default class CloakOfSwarms extends _MonsterFeatureSupport {

  static TRIGGER = "A creature that isn't a Construct or Undead starts its turn in the cloud while the cloak is active";

  get piercing(): I5eDamagePart[] {
    return this.damageTokens(this.text).filter((token) => token.type === "piercing").map((token) => token.part);
  }

  get poison(): I5eDamagePart[] {
    return this.damageTokens(this.text).filter((token) => token.type === "poison").map((token) => token.part);
  }

  override get activity(): IDDBActivityData | null {
    if (this.piercing.length === 0 || this.poison.length === 0) return null;
    return {
      noTemplate: true,
      data: {
        activation: specialActivation(CloakOfSwarms.TRIGGER),
        range: feetRange(5),
        target: targetPatch({ override: true, type: "creature", count: "1" }),
        damage: damagePatch({ parts: this.poison, onSave: "none" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.piercing.length === 0 || this.poison.length === 0) return [];
    return [
      this.extra("Swarm Damage", "ddbCloakSwarmDmg", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        generateDamage: true,
        damageParts: this.piercing,
        activationOverride: specialActivation(CloakOfSwarms.TRIGGER),
        rangeOverride: feetRange(5),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cloak of Swarms: Active",
        options: { transfer: true, disabled: true, description: "Enable while the cloak is active: Disadvantage on Dexterity (Stealth) checks." },
        changes: [DDBEnricherData.ChangeHelper.disadvantageSkillChange("ste")],
      },
    ];
  }

}
