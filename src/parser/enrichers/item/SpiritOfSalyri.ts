import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Spirit of Salyri (Obojima: Tales from the Tall Grass): for 24 hours you gain proficiency with one type
 * of armor of your choice. One effect per type (Light, Medium or Heavy armor, or Shields), picked on the
 * card.
 */
export default class SpiritOfSalyri extends DDBEnricherData {

  static ARMOR: [string, string][] = [
    ["lgt", "Light Armor"],
    ["med", "Medium Armor"],
    ["hvy", "Heavy Armor"],
    ["shl", "Shields"],
  ];

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Pick one type of armor",
      data: {
        duration: activityDuration({ units: "hour", value: "24" }),
        // Midi's automatic application would otherwise apply all four armor types
        midiProperties: { chooseEffects: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return SpiritOfSalyri.ARMOR.map(([value, label]) => ({
      name: `Spirit of Salyri: ${label}`,
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange(value, 20, "system.traits.armorProf.value")],
      options: {
        transfer: false,
        durationSeconds: 86400,
        description: `The spirit of Salyri: proficiency with ${label.toLowerCase()} for 24 hours.`,
      },
    }));
  }

}
