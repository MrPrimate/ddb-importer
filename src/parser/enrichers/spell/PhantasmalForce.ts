import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Phantasmal Force: the save creates the phantasm; its damage lands on the believer each turn and a creature can Study it to see through it. DDB folds the damage into the save roll.
 */
export default class PhantasmalForce extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Phantasm Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: {
          type: "special",
          value: null,
          condition: "Once per turn while the target believes the phantasm is real",
        },
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
        }),
        build: {
          generateDamage: true,
          generateRange: true,
          noeffect: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: this.is2014 ? 1 : 2,
              denomination: this.is2014 ? 6 : 8,
              types: ["psychic"],
            }),
          ],
        },
      }),
      slotFreeActivity({
        name: "Study",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: {
          type: "special",
          value: null,
          condition: "A creature takes the Study action to examine the illusion",
        },
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
        }),
        build: {
          generateCheck: true,
          generateRange: true,
          noeffect: true,
          checkOverride: {
            ability: "",
            associated: ["inv"],
            dc: { calculation: "spellcasting", formula: "" },
          },
          rangeOverride: rangePatch({ units: "any" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Seeing Phantasms",
        activityMatch: "Cast",
        options: {
          description: "The target believes the phantasm is real and rationalises any illogical outcomes; it can take the Study action to examine it with an Intelligence (Investigation) check against the spell save DC.",
        },
      },
    ];
  }

}
