import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = {
  override: true,
  affects: { count: "1", type: "creature", choice: false, special: "A creature you can see" },
  template: {},
};

/**
 * DDB sent a bare utility. The cast rolls the first 2d6 of the running total and the slot-free
 * Turn Start Roll adds 2d6 at the start of each of the caster's turns; the total is kept by hand.
 * Each threshold the total passes has its own slot-free activity applying just that effect: above
 * the target's Strength, Disadvantage on its Strength attacks (Total Above Strength); above its
 * Dexterity, half Speed and Advantage on attacks against it (Total Above Dexterity). Separate
 * activities rather than a choice on the roll cards: midi's chooseEffects applies exactly one
 * effect, and one roll can pass both scores. Above its current Hit Points it dies, which is left
 * to the table.
 */
export default class ClutchOfDarkness extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: TARGET,
        roll: activityRoll({ formula: "2d6", name: "Starting Total" }),
      },
    };
  }

  static threshold(name: string, condition: string, sort: number): IDDBAdditionalActivity {
    return slotFreeActivity({
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activation: activityActivation({ type: "special", value: 1, condition }),
      target: TARGET,
      overrides: {
        data: {
          sort,
          // the threshold effect ends with the spell
          flags: { ddbimporter: { joinConcentration: true } },
        },
      },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Start Roll",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each of your turns: add the roll to the total",
        }),
        target: TARGET,
        build: { noeffect: true },
        overrides: {
          data: {
            sort: 2,
            roll: activityRoll({ formula: "2d6", name: "Added to the Total" }),
          },
        },
      }),
      ClutchOfDarkness.threshold("Total Above Strength", "The total is greater than the target's Strength score", 3),
      ClutchOfDarkness.threshold("Total Above Dexterity", "The total is greater than the target's Dexterity score", 4),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Clutch of Darkness",
        activityMatch: "Cast",
        options: {
          description: "A crushing force grows inside you. The caster keeps a total of 2d6 rolls, adding 2d6 at the start of each of the caster's turns. Above your Strength score, you have Disadvantage on Strength attacks; above your Dexterity score, your Speed is halved and attack rolls against you have Advantage; above your current Hit Points, you implode and die.",
        },
      },
      {
        name: "Clutch of Darkness: Total Above Strength",
        activityMatch: "Total Above Strength",
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAbilityAttackChange("str"),
        ],
        options: {
          description: "You have Disadvantage on Strength-based attacks.",
        },
      },
      {
        name: "Clutch of Darkness: Total Above Dexterity",
        activityMatch: "Total Above Dexterity",
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
        options: {
          description: "Your Speed is halved and attack rolls against you have Advantage.",
        },
      },
    ];
  }

}
