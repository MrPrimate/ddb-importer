import DDBEnricherData from "../../data/DDBEnricherData";

export default class Lineage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  get actionType(): string {
    return "race";
  }

  /**
   * An option of a lineage trait that carries its own choice (the 2024 Elven Lineage, Gnomish
   * Lineage and Fiendish Legacy). DDBChoiceFeature decides that and names those options after the
   * book ("Drow", "Rock Gnome"); they keep the actions DDB attaches to them (the Rock Gnome's
   * clockwork device).
   */
  get isLineageChoiceOption(): boolean {
    // only choice features have the getter, so it is read off the parser untyped
    return foundry.utils.getProperty(this.ddbParser ?? {}, "isLineageChoiceOption") === true;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return this.isLineageChoiceOption;
  }

  /**
   * Shortens an option's name ("Elven Lineage: Drow Lineage" to "Elven: Drow Lineage"). A trait kept
   * whole, because its options are only a spellcasting ability (Alfar's Elven Lineage), keeps its
   * name rather than becoming "Elven".
   */
  override get override(): IDDBOverrideData | null {
    if (this.isLineageChoiceOption) return null;
    if (this.data.name.startsWith("Gnomish ") || !this.data.name.includes(":")) return null;
    return {
      data: {
        name: `${this.data.name}`.replace(/ Lineage| Legacy$/i, ""),
      },
    };
  }

}
