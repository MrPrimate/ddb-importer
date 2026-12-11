import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cast is the disfavoured creature's Charisma save: a failure gives it Disfavoured (subtract 1d4
 * from attack rolls and saving throws, as Bane; half speed) and the favoured creature gets Favoured
 * from the slot-free Favour (add 1d4, as Bless; half again its speed). The pair's effects end when
 * either is knocked out or killed. One more pair for every two slot levels above 2nd is text.
 */
export default class Inequality extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The disfavoured creature",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Favour",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The disfavoured creature fails the save",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The favoured creature",
          template: templatePatch(),
          override: true,
        }),
        build: { generateDamage: false },
        // Favoured ends with the spell's concentration
        overrides: { data: { sort: 2, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  #d20Changes(bonus: string): IActiveEffectChangeData[] {
    return [
      ...(["mwak", "rwak", "msak", "rsak"].map((type) =>
        DDBEnricherData.ChangeHelper.signedAddChange(bonus, 0, `system.rolls.attack.${type}.bonus`),
      )),
      DDBEnricherData.ChangeHelper.signedAddChange(bonus, 20, "system.rolls.ability.save.bonus"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const end = "These effects end for the pair if either is knocked unconscious or killed.";
    return [
      {
        name: "Inequality: Disfavoured",
        activityMatch: "Cast",
        options: {
          description: `Subtract 1d4 from your attack rolls and saving throws, and your speed is halved. You can't be affected by the bane spell. ${end}`,
        },
        changes: [
          ...this.#d20Changes("-1d4"),
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0.5"),
        ],
      },
      {
        name: "Inequality: Favoured",
        activityMatch: "Favour",
        options: {
          description: `Add 1d4 to your attack rolls and saving throws, and your speed increases by half. You can't benefit from the bless spell. ${end}`,
        },
        changes: [
          ...this.#d20Changes("+1d4"),
          DDBEnricherData.ChangeHelper.movementMultiplierChange("1.5"),
        ],
      },
    ];
  }

}
