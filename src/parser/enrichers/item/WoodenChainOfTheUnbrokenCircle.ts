import DDBEnricherData from "../data/DDBEnricherData";
import { attunedProficiencyChange, dropAutoChanges, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Wooden Chain of the Unbroken Circle (The Griffon's Saddlebag: Book One): a Chain Shirt you are trained
 * with even without Medium armor training (an attunement-conditioned self-enchantment setting the
 * armor's own proficiency, in place of DDB's actor Chain Shirt training, which covered every chain
 * shirt), adding your Wisdom modifier, up to +2, to your Armor Class while worn.
 */
export default class WoodenChainOfTheUnbrokenCircle extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      weaponDamageEnchantment("Wooden Chain of the Unbroken Circle: Training", [attunedProficiencyChange()], {
        description: "While you are attuned to the armor, you have training with it.",
      }),
      {
        name: "Wooden Chain of the Unbroken Circle: Reverent Bond",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("min(2, @abilities.wis.mod)", 20, "system.attributes.ac.bonus")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While wearing this armor, you gain a bonus to Armor Class equal to your Wisdom modifier (maximum of +2).",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // a character import reads the chain's own Chain Shirt training as the actor's and fixes the
    // armor proficient; left automatic, dnd5e uses the actor's real training plus the attuned enchantment
    foundry.utils.setProperty(this.data, "system.proficient", null);
    dropAutoChanges(this.data, ["system.traits.armorProf.value"]);
    // the Chain Shirt training was the whole of DDB's effect
    this.data.effects = (this.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== this.data.name
      || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined)?.length ?? 0) > 0);
  }

}
