import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Flashdraw Wand (Frontiers of Eberron: Quickstone): while attuned you can't be Surprised
 * (described). When you roll Initiative you can draw it to add 1d4 (an AC5e opt-in; without AC5e a
 * disabled initiative bonus to enable), and each creature within 5 feet takes 1 Lightning damage
 * (Flash, a damage activity). DDB's parse was an empty utility.
 */
export default class FlashdrawWand extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Flash",
      activationType: "special",
      activationCondition: "You roll Initiative and draw the wand (no action required)",
      overrideActivation: true,
      data: {
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["lightning"] })] }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Flashdraw";
    const description = "You can't be Surprised. When you roll Initiative you can draw the wand to add 1d4 to the roll.";
    return [
      {
        name,
        ac5eOnly: true,
        options: { transfer: true, durationSeconds: null, expiry: null, description },
        ac5eChanges: [
          helper.ac5eChange(`bonus=1d4; optin; name=${name}; description=Draw the wand as you roll`, 20, "flags.automated-conditions-5e.initiative.bonus"),
        ],
      },
      {
        name,
        ac5eNever: true,
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect when you draw it.` },
        changes: [helper.unsignedAddChange("1d4", 20, "system.attributes.init.roll.bonus")],
      },
    ];
  }

}
