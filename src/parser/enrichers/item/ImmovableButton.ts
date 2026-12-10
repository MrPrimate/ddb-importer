import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses } from "./_ItemActivities";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Immovable Button (The Griffon's Saddlebag: Book One): a Bonus Action and a command word fix the
 * button to unworn fabric (or a willing creature's) for 1 minute, holding up to 500 pounds, after which
 * its magic is spent (Hold, the item's single use). A DC 20 Strength (Athletics) check moves it up to
 * 10 feet (Move the Button), and a DC 10 Intelligence (Investigation) check finds it magical (Examine
 * the Button).
 */
export default class ImmovableButton extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hold",
      activationType: "bonus",
      activationCondition: "Press the button against fabric that is unworn or worn by a willing creature and speak the command word: it holds up to 500 pounds in place, even against gravity, and falls when overloaded. Its magic is then spent",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "object",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Move the Button", {
        ability: "str",
        skill: "ath",
        dc: "20",
        condition: "A creature takes a Utilize action: on a success it moves the fixed button up to 10 feet",
      }),
      itemCheck("Examine the Button", {
        ability: "int",
        skill: "inv",
        dc: "10",
        condition: "A creature takes a Study action: on a success it knows the button is magical, and that the fabric around an active button can be cut away",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
