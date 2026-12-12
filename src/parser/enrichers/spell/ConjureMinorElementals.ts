import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * The 2024 spell is a 15-foot emanation of difficult terrain that adds elemental damage to the
 * caster's attacks for 10 minutes. The 2014 spell of the same name summons elementals for an
 * hour, so under 2014 rules every getter stands down and the default summon activity is built.
 */
export default class ConjureMinorElementals extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? null : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    if (this.is2014) return null;
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain(),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    if (this.is2014) return null;
    return [
      {
        init: {
          name: "Extra Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          noSpellslot: true,
          generateAttack: false,
          onsave: false,
          generateTarget: true,
          generateRange: true,
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
        },
        overrides: {
          targetType: "creature",
          activationType: "special",
          noTemplate: true,
          data: {
            range: rangePatch({ units: "ft", value: "15" }),
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  denomination: 8,
                  number: 2,
                  types: ["acid", "cold", "fire", "lightning"],
                  scalingMode: "whole",
                  scalingNumber: 1,
                }),
              ],
            }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [{
      name: "Conjured Minor Elementals",
      activityMatch: "Cast",
      options: {
        durationSeconds: 600,
      },
      ac5eChanges: [
        // spellLevel reads the effect's own cast level (flags.dnd5e.spellLevel), not the weapon being rolled
        DDBEnricherData.ChangeHelper.ac5eChange(
          "bonus=(spellLevel - 2)d8[acid, cold, fire, lightning]; hasAttack && checkDistance(tokenId, opponentId) <= 15",
          20,
          "flags.automated-conditions-5e.damage.bonus",
        ),
      ],
    }];
  }

  override get override(): IDDBOverrideData | null {
    if (this.is2014) return null;
    return {
      data: {
        system: {
          target: {
            affects: {
              type: "enemy",
            },
          },
        },
      },
    };
  }

}
