import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, durationPatch, rangePatch, specialActivation, targetPatch } from "../../data/ActivityShapes";

type TPetSpecialization = "Cunning" | "Ferocity" | "Tenacity";

const SPECIALIZATIONS: TPetSpecialization[] = ["Cunning", "Ferocity", "Tenacity"];

/**
 * Pet Specialization (World of Warcraft Hunter, Beast Mastery and Survival): while the primal beast
 * is within 60 feet, Cunning adds 10 feet to your Speed, Ferocity heals you and the beast by the Wis
 * modifier when the Bloodied beast hits with Beast's Strike, and Tenacity raises your Hit Point
 * maximum by 6 plus 1 per Ranger level. DDB grants the beast's once-per-Long-Rest spell (Freedom of
 * Movement, Haste, Stoneskin) as an innate spell and the per-level Hit Points as a modifier, so only
 * the flat 6 is added here. The pick is a DDB choice whose lone option merges into this document, so
 * the specialization comes from the chosen label (all three when none). The beast's share of Cunning
 * (10 feet on all its speeds) and Tenacity (the Ranger level in Hit Points, fixed when applied) is an
 * effect the "Empower Beast" utility applies to the summoned beast.
 */
export default class PetSpecialization extends DDBEnricherData {

  get specializations(): TPetSpecialization[] {
    const names = [
      ...(this.ddbParser._chosen ?? []).map((choice) => choice.label),
      this.data.name,
    ].map((name) => (name ?? "").trim());
    const chosen = SPECIALIZATIONS.filter((spec) => names.some((name) => name === spec || name.endsWith(`: ${spec}`)));
    return chosen.length > 0 ? chosen : SPECIALIZATIONS;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  /** The lone specialization that gives the beast something, if that is what was picked. */
  get beastSpecialization(): TPetSpecialization | null {
    const specs = this.specializations;
    return specs.length === 1 && specs[0] !== "Ferocity" ? specs[0] : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    if (this.beastSpecialization) {
      // Tenacity's extra Hit Points need a heal too: an NPC's current Hit Points do not follow its maximum
      const tenacity = this.beastSpecialization === "Tenacity";
      activities.push({
        init: {
          name: "Empower Beast",
          type: tenacity ? DDBEnricherData.ACTIVITY_TYPES.HEAL : DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          ...(tenacity
            ? {
              generateHealing: true,
              healingPart: DDBEnricherData.basicDamagePart({
                customFormula: `@classes.${this.classIdentifier("Ranger")}.levels`,
                types: ["healing"],
              }),
            }
            : {}),
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          generateDuration: true,
          activationOverride: specialActivation(tenacity ? "When your primal beast appears: apply the effect, then the healing" : "When your primal beast appears"),
          targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
          rangeOverride: rangePatch({ units: "ft", value: "60", special: "" }),
          durationOverride: durationPatch({ units: "perm", value: "", special: "While the beast is within 60 feet of you" }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
        },
      });
    }
    if (this.specializations.includes("Ferocity")) {
      activities.push({
        init: { name: "Ferocity: Regain Hit Points", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateHealing: true,
          generateConsumption: false,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "The Bloodied beast hits with Beast's Strike: you and the beast each regain",
          }),
          targetOverride: targetPatch({ type: "creature", count: "2", override: true }),
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@abilities.wis.mod", types: ["healing"] }),
        },
      });
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const specs = this.specializations;
    const effects: IDDBEffectHint[] = [];
    if (specs.length !== 1) return effects;
    if (specs[0] === "Cunning") {
      effects.push({
        name: "Pet Specialization: Cunning",
        options: { transfer: true, description: "While your primal beast is within 60 feet of you, your Speed and all of its speeds increase by 10 feet." },
        changes: [DDBEnricherData.ChangeHelper.movementBonusChange(10)],
      }, {
        name: "Pet Specialization: Cunning (Beast)",
        activityMatch: "Empower Beast",
        options: { durationSeconds: null, expiry: null, description: "While within 60 feet of the ranger, all the beast's speeds increase by 10 feet." },
        changes: [DDBEnricherData.ChangeHelper.movementBonusChange(10)],
      });
    } else if (specs[0] === "Tenacity") {
      effects.push({
        name: "Pet Specialization: Tenacity",
        options: { transfer: true, description: "Your Hit Point maximum increases by 6 (DDB's modifier adds 1 per Ranger level); your primal beast's by your Ranger level." },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("6", 20, "system.attributes.hp.bonuses.overall"),
        ],
      }, {
        name: "Pet Specialization: Tenacity (Beast)",
        activityMatch: "Empower Beast",
        // the ranger's level, fixed when the effect is applied to the beast
        originReplacement: true,
        options: { durationSeconds: null, expiry: null, description: "The beast's Hit Point maximum increases by the ranger's level." },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange(
            `@classes.${this.classIdentifier("Ranger")}.levels`,
            20,
            // an NPC's Hit Point maximum is stored, so hp.bonuses.overall would do nothing
            "system.attributes.hp.max",
          ),
        ],
      });
    }
    return effects;
  }

}
