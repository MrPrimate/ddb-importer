import DDBEnricherData from "../data/DDBEnricherData";

/**
 * As Sanctum of the Shepherd: the cast rolls the 2d10 Temporary Hit Points, applied to the chosen
 * creatures that finish a Long Rest in the Sphere, with an effect for the rest of the 24 hours (16
 * hours after an 8-hour rest begun as the spell was cast). The effect gives Advantage on Charisma
 * checks made with a skill the creature is proficient in: a check rule on dnd5e's skill roll data
 * (`roll.type`, `roll.ability`, `roll.proficient`).
 */
export default class SanctumOfTheFlock extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sanctum of the Flock",
        options: {
          durationSeconds: 57600,
          description: "Apply to the chosen creatures that finish a Long Rest in the Sphere. For the remainder of the 24 hours they have Advantage on Charisma checks that use one of their skill proficiencies; the duration assumes an 8-hour rest begun as the spell was cast, so set it to what is left of the 24 hours if the rest started later or was shorter.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("check", {
            conditions: [
              { k: "roll.type", o: "exact", v: "skill" },
              { k: "roll.ability", o: "exact", v: "cha" },
              { k: "roll.proficient", o: "exact", v: true },
            ],
          }),
        ],
      },
    ];
  }

}
