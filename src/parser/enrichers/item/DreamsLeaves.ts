import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowDrug from "./_GrimHollowDrug";

/**
 * Dreams Leaves (Grim Hollow Campaign Guide): an optional trance of 1 hour with the Unconscious
 * condition, ended early by damage. Completing it gives a Reaction reroll of one D20 Test before
 * your next Long Rest, as an effect on you, since the leaves are gone by then. Using that reroll
 * causes the addiction: Disadvantage on saving throws.
 */
export default class DreamsLeaves extends GrimHollowDrug {

  get doseEffect(): IDDBEffectHint {
    return {
      name: "Dreams Leaves: Trance",
      statuses: ["Unconscious"],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "You choose to fall into a blissful trance for 1 hour, during which you have the Unconscious condition. Taking damage ends the trance early.",
      },
    };
  }

  override get extraDoseEffects(): IDDBEffectHint[] {
    return [{
      name: "Dreams Leaves: Insight",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: "longRest",
        description: "Apply if you remained in the trance for the full hour. Once before you finish your next Long Rest, you can take a Reaction to reroll a D20 Test and use the new result; using it addicts you to Dreams Leaves. Remove this effect when used or after a Long Rest.",
      },
    }];
  }

  override get addictionTrigger(): string {
    return "Apply when you use the Insight reroll.";
  }

  get addictionEffect(): IDDBEffectHint {
    return {
      // per-ability keys: a mode on system.rolls.ability.save is lost on actors without stored roll data
      changes: DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange(ability.value)),
      options: {
        description: "Disadvantage on saving throws. Consuming another dose negates this until you finish a Long Rest.",
      },
    };
  }

}
