import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** The touched creature has Resistance to one damage type the caster picks, one effect per type (midi asks for one). */
export default class ProtectionRune extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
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
