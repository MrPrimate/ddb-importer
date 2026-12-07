import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Moonswaddled Armor (The Griffon's Saddlebag: Book One): +1 to AC only between dusk and dawn (a
 * disabled toggle in place of DDB's always-on magical bonus). Hit Dice spent on a Short Rest after dusk
 * restore their maximum (text).
 */
export default class MoonswaddledArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Moonswaddled Armor: Night",
      changes: [DDBEnricherData.ChangeHelper.addChange("1", 20, "system.attributes.ac.bonus")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "+1 to Armor Class while wearing the armor between dusk and dawn. Enable this effect at dusk.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { armor: { magicalBonus: null } } } };
  }

}
