import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Lustrous Harpy Feather (Frontiers of Eberron: Quickstone): once, you can choose Advantage on a
 * Charisma (Persuasion) check, after which the feather becomes nonmagical. An AC5e opt-in on
 * Persuasion that spends the feather's one use (without AC5e, a disabled effect to enable for that
 * check); DDB's empty utility stays to spend the use by hand.
 */
export default class LustrousHarpyFeather extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Use the Feather's Luster",
      addItemConsume: true,
      activationCondition: "You make a Charisma (Persuasion) check: the feather then becomes nonmagical",
      overrideActivation: true,
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "1" }), retainUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Lustrous Harpy Feather";
    const description = "Once, Advantage on a Charisma (Persuasion) check; the feather then loses its luster and becomes nonmagical.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; skill.per; usesCount=Item.${helper.SELF_IDENTIFIER}; name=${name}; description=Use the feather's one Advantage`, 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.skillRollModeChange("per", helper.ADVANTAGE)],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for that check, then spend the feather's use.` },
      },
    ];
  }

}
