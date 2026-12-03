import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Philter of Enchanted Fortune (Book of Ebon Tides): the drinker has Advantage on its next three
 * ability checks, attack rolls or saving throws (death saves included). With AC5e that is one d20
 * Advantage flag spending three uses, after which AC5e removes the applied effect; without it the
 * effect is a reminder to delete after the third roll.
 */
export default class PhilterOfEnchantedFortune extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Philter of Enchanted Fortune: Good Fortune",
        options: {
          transfer: false,
          description: "Advantage on your next three ability checks, attack rolls, or saving throws (including death saving throws). Remove this effect after the third.",
        },
        // `d20` covers attacks, checks (and initiative) and saves (and death saves)
        ac5eChanges: [helper.ac5eChange("usesCount=3; 1", 20, "flags.automated-conditions-5e.d20.advantage")],
      },
    ];
  }

}
