import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses, summonBonuses, summonMatch } from "../../data/ActivityShapes";

export default class PrimalCompanionSummon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Summon After Long Rest",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      activationType: "longRest",
      activationCondition: "After a Long Rest",
      addActivityConsume: true,
      data: {
        uses: limitedUses({
          max: "1",
          spent: null,
          period: "lr",
          override: true,
        }),
        bonuses: summonBonuses({
          ac: "@abilities.wis.mod",
          hd: `@classes.${this.classIdentifier("Ranger")}.levels`,
          hp: `@classes.${this.classIdentifier("Ranger")}.levels * 5`,
          attackDamage: "@abilities.wis.mod",
        }),
        match: summonMatch({ attacks: true, proficiency: true }),
      },
    };
  }

}
