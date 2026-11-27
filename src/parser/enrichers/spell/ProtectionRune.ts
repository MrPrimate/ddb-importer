import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";

/** The touched creature has Resistance to one damage type the caster picks, one effect per type (midi asks for one). */
export default class ProtectionRune extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.allDamageTypes().map((type) => ({
      name: `Protection Rune: ${utils.capitalize(type)}`,
      options: {
        description: `A protective rune is etched into your skin: you have Resistance to ${utils.capitalize(type)} damage.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.damageResistanceChange(type),
      ],
    }));
  }

}
