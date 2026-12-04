import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, itemFeature, itemUses, optinCheckAdvantage, optinSkillAdvantage, setItemCastCharges } from "./_ItemActivities";

/**
 * Appraiser's Eye (The Griffon's Saddlebag: Book Two): 3 charges, regaining 1d3 at dawn, usable
 * unattuned; an action and a charge cast identify. dnd5e shows the item's identify cast only to an
 * attuned wielder, so the parsed action is the unattuned path, and the cast takes the item's action
 * rather than the spell's minute. Attuned and in your socket, Advantage on Intelligence checks to
 * value an item and Wisdom (Perception) checks relying on sight (AC5e opt-ins), and a description
 * utility for the eye as legend lore's component.
 */
export default class AppraisersEye extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    // a character import has no parsed pool, so the parse adds no use to spend; the charges work
    // unattuned, and dnd5e hides the identify cast until attuned, so this is the unattuned use
    return {
      name: "Identify (Unattuned)",
      activationType: "action",
      activationCondition: "Spend a charge to cast identify from the eye; when attuned, use the Identify cast instead",
      overrideActivation: true,
      addItemConsume: true,
      primaryOnly: true,
      data: { visibility: { requireMagic: false } },
    };
  }

  override async cleanup(): Promise<void> {
    // a DDB item spell can arrive with no charge cost of its own
    setItemCastCharges(this.data, [{ spell: "Identify", charges: 1 }]);
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== "Identify") continue;
      activity.activation = { type: "action", value: 1, condition: "", override: true } as I5eActivity["activation"];
    }
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const component = itemFeature("Legend Lore Component", {
      condition: "Use the eye as legend lore's material component: a cumulative 10 percent chance it is consumed (attuned, the chance isn't cumulative, and it only loses this property)",
    });
    foundry.utils.setProperty(component, "overrides.data.visibility.requireMagic", false);
    return [component];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinCheckAdvantage(
        "Appraiser's Eye: Appraisal",
        ["int"],
        "Intelligence check to determine an item's value",
        "Advantage on Intelligence checks you make to determine an item's value.",
      ),
      ...optinSkillAdvantage(
        "Appraiser's Eye: Sight",
        "prc",
        "Wisdom (Perception) check that relies on sight",
        "Advantage on Wisdom (Perception) checks that rely on sight.",
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
