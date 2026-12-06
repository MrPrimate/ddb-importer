import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Lupine Mask (The Griffon's Saddlebag: Book Two): Advantage on Wisdom (Perception) checks relying on
 * hearing and smell, and on Wisdom (Animal Handling) checks to interact with dogs and doglike beasts.
 * Neither condition is visible to a roll, so they are AC5e opt-ins on those skills; DDB's utility is
 * kept as the reminder.
 */
export default class LupineMask extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Lupine Mask",
        options: {
          description: "Advantage on Wisdom (Perception) checks that rely on hearing or smell, and on Wisdom (Animal Handling) checks made to interact with dogs and doglike beasts such as foxes, jackals and wolves.",
        },
        ac5eChanges: [
          helper.ac5eChange("skill.prc; optin; name=Lupine Mask (Hearing or Smell)", 20, "flags.automated-conditions-5e.check.advantage"),
          helper.ac5eChange("skill.ani; optin; name=Lupine Mask (Doglike Beasts)", 20, "flags.automated-conditions-5e.check.advantage"),
        ],
      },
    ];
  }

}
