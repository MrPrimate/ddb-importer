import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Boots of the Vigilant (Tal'Dorei Campaign Setting Reborn): after you roll initiative, add a d8 to
 * it, once per dawn (the item's use, kept spent across a re-import). The parsed utility rolls the d8;
 * with AC5e an initiative opt-in adds it and spends the use.
 */
export default class BootsOfTheVigilant extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Sense Danger",
      activationType: "special",
      activationCondition: "After you roll initiative: add the d8 to it",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d8", name: "Initiative Bonus" },
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Boots of the Vigilant",
      ac5eOnly: true,
      options: { transfer: true, durationSeconds: null, expiry: null, description: "Once per dawn, add 1d8 to an initiative roll." },
      ac5eChanges: [
        helper.ac5eChange(
          `bonus=1d8; optin; usesCount=Item.${helper.SELF_IDENTIFIER}; name=Boots of the Vigilant; description=Add 1d8 to this initiative roll`,
          20,
          "flags.automated-conditions-5e.initiative.bonus",
        ),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
