import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Murgaxor's Elixir of Life (Strixhaven: A Curriculum of Chaos): whoever drinks it has Advantage on
 * death saving throws for 24 hours, an effect the drink applies. Drink targets you, so dnd5e offers
 * the effect with nothing targeted; Administer gives it to another creature, spending the same dose.
 */
export default class MurgaxorsElixirOfLife extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Administer",
          targetType: "creature",
          targetCount: 1,
          data: { range: { value: null, units: "touch", special: "", override: true } },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Murgaxor's Elixir of Life",
      options: {
        transfer: false,
        durationSeconds: 86400,
        description: "Advantage on death saving throws for 24 hours.",
      },
      changes: [DDBEnricherData.ChangeHelper.advantageDeathSaveChange()],
    }];
  }

}
