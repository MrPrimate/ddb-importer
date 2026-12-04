import DDBEnricherData from "../data/DDBEnricherData";
import { DICTIONARY } from "../../../config/_module";
import { itemUses, optinCheckAdvantage } from "./_ItemActivities";

/**
 * Bloodhound Amulet (The Griffon's Saddlebag: Book Two): Advantage on ability checks that rely on
 * smell (an AC5e opt-in on every ability), and once per dawn an action shows a chosen scent as red
 * vapor for up to 1 hour.
 */
export default class BloodhoundAmulet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Focus on a Scent",
      activationCondition: "You perceive the chosen smell visually as a cloud of red vapor",
      overrideActivation: true,
      addItemConsume: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Bloodhound Amulet: Keen Smell",
      DICTIONARY.actor.abilities.map((ability) => ability.value),
      "Ability check that relies on smell",
      "Advantage on any ability check that relies on smell.",
    );
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
