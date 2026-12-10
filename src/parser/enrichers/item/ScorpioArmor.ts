import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * Scorpio Armor (The Griffon's Saddlebag: Book Two), half plate or plate whose first benefits work
 * unattuned (optional attunement): no Stealth Disadvantage in dim light or darkness (a disabled
 * enchantment removing the armor's own Stealth Disadvantage, to enable there), and 5
 * feet less speed in sunlight (a disabled effect to enable there). Attuned: Advantage on saves against
 * poison (an opt-in), and a bonus action pulse reveals creatures on the ground within 30 feet as
 * tremorsense would, once per dusk (DDB's item use).
 */
export default class ScorpioArmor extends DDBEnricherData {

  static PULSE = "Pulse of Awareness";

  override get activity(): IDDBActivityData {
    return {
      name: ScorpioArmor.PULSE,
      activationType: "bonus",
      activationCondition: "Close your eyes and speak the command word: you know the presence and location of every creature on the ground within 30 feet of you, as if you had tremorsense",
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Scorpio Armor: In Sunlight",
        changes: [helper.signedAddChange("-5", 20, "system.attributes.movement.speeds.walk")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Your speed is reduced by 5 feet while you're in sunlight. Enable this effect in sunlight.",
        },
      },
      {
        // an Advantage would also cancel any other Advantage on the check; this drops only the armor's
        type: "enchant",
        name: "Scorpio Armor: Shadowed Stealth",
        changes: [helper.subtractChange("stealthDisadvantage", 20, "system.properties")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "The armor doesn't impose Disadvantage on Dexterity (Stealth) checks while you're in dim light or darkness. Enable this effect there.",
        },
      },
      ...optinSaveAdvantage(
        "Scorpio Armor: Poison Resilience",
        "A save against poison while attuned to the armor",
        "While attuned to the armor and wearing it, you have Advantage on saving throws against poison.",
      ),
    ];
  }

  override async cleanup(): Promise<void> {
    // the stealth and sunlight clauses work unattuned; the pulse needs attunement
    if ("attunement" in this.data.system) foundry.utils.setProperty(this.data, "system.attunement", "optional");
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      foundry.utils.setProperty(activity, "visibility.requireMagic", false);
      foundry.utils.setProperty(activity, "visibility.requireAttunement", activity.name === ScorpioArmor.PULSE);
    }
  }

}
