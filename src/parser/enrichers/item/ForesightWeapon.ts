import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";

/**
 * Every Foresight weapon: the first attack against each creature in an encounter has Advantage, and
 * if that attack hits the weapon's damage dice are maximised. AC5e cannot track the first attack per creature,
 * so both are tick boxes in the roll dialogs; the macro activity works the maximum out for tables
 * without AC5e. Once per dawn (DDB's item use), a reaction turns a miss with the weapon into a hit.
 */
export default class ForesightWeapon extends DDBEnricherData {

  /** DDB's family root, an ammunition record, which has no dawn use to spend. */
  get #isRoot(): boolean {
    return this.ddbParser?.originalName === "Foresight Weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.maximumDamageActivity({
        condition: "Your first attack with this weapon against a creature during an encounter hits",
        parameters: { title: "Foresight", thisItem: true },
      }),
      ...(!this.#isRoot
        ? [itemFeature("Shift Causality", {
          activationType: "reaction",
          condition: "When you miss with an attack using this weapon: the miss becomes a hit",
          charges: "1",
        })]
        : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Foresight: First Attack Advantage";
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Foresight: First Attack",
        description: "Maximize the weapon's damage dice when your first attack against a creature in an encounter hits (not a later hit after a first miss).",
        condition: helper.ac5eSelfItemCondition(),
        addTo: "base",
        optin: true,
      }),
      {
        name,
        ac5eOnly: true,
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Advantage on the first attack roll with this weapon against each creature in an encounter." },
        ac5eChanges: [
          helper.ac5eChange(`optin; ${helper.ac5eSelfItemCondition()}; name=${name}; description=First attack with the Foresight weapon against this creature this encounter`, 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the weapons no limited use, so on a character import this is the reaction's only use
    return this.#isRoot
      ? { retainUseSpent: true }
      : itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
