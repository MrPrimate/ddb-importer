import DDBEnricherData from "../data/DDBEnricherData";
import SiegeArtillery from "./_SiegeArtillery";
import { hasItemSource } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Siege Staff. Exploring Eberron's record (source 225) is the family's root: its models (Blast,
 * Focus and Force Staff, the Long Rod) are separate records with their own enrichers, so it gets a
 * description-only Release with arcane artillery's three Magic actions in place of DDB's quarterstaff
 * swing. The other printing keeps the strike, fire pot and trebuchet activities below.
 */
export default class SiegeStaff extends DDBEnricherData {

  get isExploringEberron(): boolean {
    return hasItemSource(this, 225);
  }

  override get type(): IDDBActivityType | null {
    return this.isExploringEberron ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get addAutoAdditionalActivities(): boolean {
    return !this.isExploringEberron;
  }

  override get clearAutoEffects(): boolean {
    return this.isExploringEberron;
  }

  override get activity(): IDDBActivityData {
    if (this.isExploringEberron) {
      return {
        name: "Release",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activationType: "action",
        activationCondition: `${SiegeArtillery.ACTIVATION}. The effect depends on the staff's model`,
        overrideActivation: true,
        noTemplate: true,
        data: {
          range: { value: null, units: "spec", special: "By the staff's model", override: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      };
    }
    return {
      addItemConsume: false,
      noeffect: true,
      data: {
        damage: {
          includeBase: true,
          parts: [],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isExploringEberron) return [];
    return [
      {
        init: {
          name: "Battering Strike Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateTarget: true,
          noeffect: true,
        },
        overrides: {
          targetType: "creature",
          activationType: "special",
          addItemConsume: true,
          itemConsumeValue: "1",
          addConsumptionScalingMax: "@item.uses.value",
          data: {
            damage: {
              includeBase: false,
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: "(@scaling)d6",
                  types: ["bludgeoning"],
                }),
              ],
            },
          },
        },
      },
      {
        init: {
          name: "Fire Pot Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateTarget: true,
          noeffect: true,
        },
        overrides: {
          targetType: "creature",
          activationType: "special",
          addItemConsume: false,
          data: {
            damage: {
              onSave: "half",
              includeBase: false,
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 2,
                  denomination: 6,
                  types: ["fire"],
                }),
              ],
            },
          },
        },
      },
      {
        init: {
          name: "Trebuchet",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: true,
          generateActivation: true,
          generateTarget: true,
          noeffect: true,
        },
        overrides: {
          targetType: "creature",
          activationType: "action",
          addItemConsume: true,
          itemConsumeValue: "3",
          data: {
            save: {
              ability: ["dex"],
              dc: {
                calculation: "spellcasting",
                formula: "",
              },
            },
            damage: {
              onSave: "half",
              includeBase: false,
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 4,
                  denomination: 8,
                  types: ["bludgeoning"],
                }),
              ],
            },
          },
        },
      },
      DDBEnricherData.maximumDamageActivity({
        condition: "When you attack an object with the staff and hit",
        parameters: { title: "Maximum Damage Against an Object", thisItem: true },
      }),
    ];
  }

  // AC5e cannot tell an object from a creature, so maximising the staff's dice is a tick box
  override get effects(): IDDBEffectHint[] {
    if (this.isExploringEberron) return [];
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Siege Staff: Objects",
        description: "Maximize the staff's weapon damage dice when you hit an object.",
        condition: DDBEnricherData.ChangeHelper.ac5eSelfItemCondition(),
        addTo: "base",
        optin: true,
      }),
    ];
  }

}
