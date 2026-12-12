import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch } from "../data/ActivityShapes";

export default class EnergyRedirection extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Energy Redirection",
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      data: {
        save: activitySave({
          ability: ["dex"],
          calculation: "con",
        }),
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 12, bonus: "@abilities.con.mod", types: DDBEnricherData.allDamageTypes() })],
        }),
      },
    };
  }

}
