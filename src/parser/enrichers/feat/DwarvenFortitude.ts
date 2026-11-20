import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Xanathar's Guide Dwarven Fortitude: whenever you take the Dodge action in combat, you can spend
 * one Hit Point Die to heal its roll plus your Constitution modifier, at least 1 in total (the
 * feat text; DDB's action snippet clamps the modifier instead). DDB's action
 * already spends the largest Hit Point Die; this makes it the heal, reading the spent die from
 * `@consumed.hd`.
 */
export default class DwarvenFortitude extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityDwaFofNe0",
      name: "Dwarven Fortitude",
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activationType: "special",
      activationCondition: "You take the Dodge action in combat",
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "max(1, @consumed.hd + @abilities.con.mod)",
          types: ["healing"],
        }),
        consumption: {
          targets: [
            { type: "hitDice", target: "largest", value: "1", scaling: { mode: "", formula: "" } },
          ],
          scaling: { allowed: false, max: "" },
          spellSlot: false,
        },
      },
    };
  }

}
