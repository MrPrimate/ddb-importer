import Generic from "../Generic";
import { durationPatch, rangePatch } from "../../data/ActivityShapes";

/**
 * Strength of Spirit (Haunted Sorcery). The phantom companion comes from the Find Familiar spell, so
 * no summon here can carry its extra Hit Points: a heal applies them to the familiar instead. Its
 * effect raises the Hit Point maximum (fixed at four times the sorcerer's level when applied) and
 * the heal fills the new Hit Points, since an NPC's current Hit Points do not follow its maximum. DDB's Life Drain command is kept as the
 * Generic fallback builds it.
 */
export default class StrengthOfSpirit extends Generic {

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Empower Phantom Companion",
          type: Generic.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateActivation: true,
          generateHealing: true,
          healingPart: Generic.basicDamagePart({
            customFormula: `4 * @classes.${this.classIdentifier("Sorcerer")}.levels`,
            types: ["healing"],
          }),
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          generateDuration: true,
          activationOverride: { type: "special", value: null, condition: "When your phantom companion appears: apply the effect, then the healing" },
          targetOverride: { override: true, affects: { type: "creature", count: "1" }, template: {} },
          rangeOverride: rangePatch({ units: "spec", value: null, special: "Your phantom companion" }),
          durationOverride: durationPatch({ units: "perm", value: "", special: "Until the familiar disappears" }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Strength of Spirit",
        activityMatch: "Empower Phantom Companion",
        // the sorcerer's level, fixed when the effect is applied to the familiar
        originReplacement: true,
        options: {
          durationSeconds: null,
          expiry: null,
          description: "The familiar's Hit Point maximum increases by four times the sorcerer's level.",
        },
        changes: [
          Generic.ChangeHelper.unsignedAddChange(
            `4 * @classes.${this.classIdentifier("Sorcerer")}.levels`,
            20,
            // an NPC's Hit Point maximum is stored, so hp.bonuses.overall would do nothing
            "system.attributes.hp.max",
          ),
        ],
      },
    ];
  }

}
