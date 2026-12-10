import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Whispering Cloak (Book of Ebon Tides): blindsight 60 feet (DDB's modifier). Pulling the hood up (an
 * action) gives a shadow form for up to an hour a day, counted in 1-minute increments and reset at
 * dusk: the item's 60 uses are minutes, the activity spending one per minute of the form. In shadow
 * form your AC rises by 2, you have Advantage on Stealth checks and can pass through 1-inch gaps, but
 * you can't attack with nonmagical weapons or pick up or hand over objects.
 */
export default class WhisperingCloak extends DDBEnricherData {

  static FORM = "Shadow Form";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: WhisperingCloak.FORM,
      activationType: "action",
      activationCondition: "Pull the hood up (pulling it down is also an action); spend one use per minute in shadow form",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      // one minute per use spent, as Candle of the Deep: the form (and its applied effect) lasts as
      // many minutes as were spent
      addScalingMode: "amount",
      addScalingFormula: "",
      addConsumptionScalingMax: "@item.uses.max",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "@scaling" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Whispering Cloak: Shadow Form",
        activityMatch: WhisperingCloak.FORM,
        options: {
          transfer: false,
          // no counted duration of its own: dnd5e stamps the activity's minutes (the uses spent)
          durationSeconds: null,
          expiry: null,
          description: "AC +2, Advantage on Dexterity (Stealth) checks, and you can move through a space as narrow as 1 inch. You can cast spells, but can't attack with nonmagical weapons, pick up objects, or give objects you carry to others.",
        },
        changes: [
          helper.addChange("2", 20, "system.attributes.ac.bonus"),
          helper.skillRollModeChange("ste", helper.ADVANTAGE),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // an hour of shadow form a day, in minutes; DDB's parse read one use and sends no limited use
    return itemUses(this, "60", [{ period: "dusk", type: "recoverAll", formula: "" }]);
  }

}
