import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, dropOwnUseCastFallbacks, fillUnstagedMagicalBonus, finishOwnUseCasts, ownUseCastFallbacks } from "./_ItemActivities";

/**
 * Armor of the Valiant Soul, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant,
 * Awakened, Exalted, the unsuffixed record carrying the exalted text): scale mail with a +1, +2 or
 * +3 AC bonus (DDB's). Command once per long rest (DC 14, 16, 18; one, three or five targets).
 * Awakened: resistance to acid and immunity to Frightened; exalted: immunity to acid, and friendly
 * creatures within 15 feet are immune to Frightened while you are conscious (an Aura Effects aura,
 * or a Valiant Presence area applying the immunity without it, removed by hand). The unsuffixed
 * record's effect had both acid resistance and immunity, so the effects are rebuilt per stage, and
 * it gets the exalted +3 DDB left off. The command cast is DDB's item spell or the one read from
 * the description; a Cast Command utility on its own long-rest use stands in when the spell is not
 * in the compendium.
 */
export default class ArmorOfTheValiantSoul extends DDBEnricherData {

  static PRESENCE = "Valiant Presence";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  get casts(): Parameters<typeof finishOwnUseCasts>[1] {
    return [{
      spell: "Command",
      dc: [14, 16, 18][this.stage],
      period: "lr" as const,
      ...(this.stage >= 1
        ? {
          target: {
            prompt: true,
            affects: { count: this.stage === 1 ? "3" : "5", type: "creature", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          } as Omit<I5eActivityTarget, "override">,
        }
        : {}),
    }];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.stage >= 2 ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData {
    if (this.stage < 2) return {};
    return {
      name: ArmorOfTheValiantSoul.PRESENCE,
      activationType: "special",
      activationCondition: "While you are conscious: friendly creatures within 15 feet are immune to the Frightened condition (use when they enter or start there)",
      noConsumeTargets: true,
      targetType: "ally",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "ally", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "15", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "spec", special: "While within 15 feet of you and you are conscious", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks(this.casts);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, this.casts);
    dropOwnUseCastFallbacks(this, this.casts);
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const presence = "Immune to the Frightened condition while within 15 feet of the conscious wearer of the Armor of the Valiant Soul.";
    const manual = `${presence} Delete it when you leave the area or the wearer falls unconscious.`;
    return [
      ...(this.stage >= 1
        ? [{
          name: "Armor of the Valiant Soul",
          changes: [
            this.stage >= 2 ? helper.damageImmunityChange("acid") : helper.damageResistanceChange("acid"),
            helper.conditionImmunityChange("frightened"),
          ],
          options: {
            transfer: true,
            durationSeconds: null,
            expiry: null,
            description: `${this.stage >= 2 ? "Immunity" : "Resistance"} to acid damage and immunity to the Frightened condition while wearing the armor.`,
          },
        }]
        : []),
      ...(this.stage >= 2
        ? [
          {
            name: ArmorOfTheValiantSoul.PRESENCE,
            activityMatch: ArmorOfTheValiantSoul.PRESENCE,
            auraeffectsNever: true,
            changes: [helper.conditionImmunityChange("frightened")],
            options: { transfer: false, durationSeconds: null, expiry: null, description: manual },
          },
          {
            name: ArmorOfTheValiantSoul.PRESENCE,
            auraeffectsOnly: true,
            changes: [helper.conditionImmunityChange("frightened")],
            options: { transfer: true, durationSeconds: null, expiry: null, description: presence },
            daeStackable: "noneNameOnly",
            auraeffects: {
              applyToSelf: false,
              bestFormula: "",
              canStack: false,
              collisionTypes: ["move"],
              combatOnly: false,
              disableOnHidden: false,
              distanceFormula: "15",
              disposition: 1,
              evaluatePreApply: true,
              overrideName: "",
              // only while the wearer is conscious
              script: `!sourceToken.actor.statuses.has("unconscious")`,
            },
          },
        ]
        : []),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => fillUnstagedMagicalBonus(enricher, 3),
    };
  }

}
