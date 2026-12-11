import DDBEnricherData from "../../data/DDBEnricherData";
import { bonusActivation } from "../../data/ActivityShapes";

export default class PsychicBlade extends DDBEnricherData {

  /**
   * The 2024 Soulknife's Psychic Blades offers a Dexterity or Strength option, each carrying its own
   * attack actions. The blade is finesse, so the options are one weapon: the attack becomes the
   * Psychic Blade weapon and the options are never built.
   */
  override get noChoiceBuild(): boolean {
    return this.isClass("Rogue") && !this.isAction;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isClass("Rogue") || !this.isAction) return null;
    // DDB pins the option's ability; finesse picks the better of Strength and Dexterity. The
    // option's action is "Psychic Blades: Melee", so the name follows the unchosen build's action.
    return {
      name: "Psychic Blades",
      data: {
        attack: {
          ability: "",
        },
      },
    };
  }

  get bardActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          includeBase: false,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("College of Whispers")}.psychic-blades`,
              type: "psychic",
            }),
          ],
        },
        overrides: {
          activationType: "special",
          activationCondition: "Hit the target with a weapon",
          addItemConsume: true,
          itemConsumeTargetName: "Bardic Inspiration",
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isClass("Bard")) return this.bardActivities;
    if (!this.isAction) return [];
    if (!this.isClass("Rogue")) return [];
    return [
      {
        init: {
          name: "Bonus Action Attack",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateConsumption: false,
          includeBase: false,
          generateTarget: true,
          generateDamage: true,
          attackOverride: {
            ability: "",
            type: {
              value: "melee",
              classification: "weapon",
            },
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 4,
              type: "psychic",
              bonus: "@mod",
            }),
          ],
          activationOverride: bonusActivation(),
        },
      },
    ];
  }

  /**
   * The Soulknife's weapon is identified as the official one: Tasha's "psychic-blades", the PHB's
   * "psychic-blade". The feature keeps "psychic-blades" in both.
   */
  override get identifier(): string | null {
    if (!this.isClass("Rogue") || this.document.type === "feat") return null;
    return this.is2014 ? "psychic-blades" : "psychic-blade";
  }

  override get override(): IDDBOverrideData | null {
    if (!this.isClass("Rogue")) return null;

    if (this.document.type === "feat") {
      return {
        descriptionSuffix: `<section class="secret ddbSecret" id="secret-ddbPsychicBlades">
This features attacks have been created as the "Psychic Blade" weapon and can be found in the inventory.
</secret>`,
      };
    } else {
      return {
        data: {
          name: "Psychic Blade",
          system: {
            damage: {
              base: DDBEnricherData.basicDamagePart({
                number: 1,
                denomination: 6,
                type: "psychic",
              }),
            },
            mastery: "vex",
            range: {
              value: 60,
              long: 120,
              reach: 5,
            },
            type: {
              value: "simpleM",
            },
            properties: ["fin", "thr"].concat(this.data.system.properties ?? []),
          },
        },
      };
    }

  }
}
