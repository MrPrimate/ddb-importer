import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Puzzler's Wit (The Book of Many Things): 3 charges, regaining 1d4 - 1 at dawn (the parse
 * regained all); spend one when you make an Intelligence check for Advantage (an AC5e opt-in, a
 * disabled fallback otherwise).
 */
export default class RingOfPuzzlersWit extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Puzzler's Insight",
      activationType: "special",
      activationCondition: "When you make an Intelligence check: Advantage on it",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() },
    };
  }

  /** The opt-in spends a charge (as the Cursed Luckstone); without AC5e, a disabled fallback. */
  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Puzzler's Insight";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; ability.int; usesCount=Item.${helper.SELF_IDENTIFIER}; name=${name}; description=Spend a charge: Advantage on this Intelligence check`, 20, "flags.automated-conditions-5e.check.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Advantage on an Intelligence check for a charge." },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.abilityCheckRollModeChange("int", helper.ADVANTAGE)],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: "Advantage on an Intelligence check for a charge. Enable this effect for the check and spend the charge with Puzzler's Insight." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d4 - 1" }]);
  }

}
