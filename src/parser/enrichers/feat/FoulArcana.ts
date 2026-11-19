import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cthulhu by Torchlight I Opened the Gate, the "Foul Arcana" DDB action: a spell gains +2 to its
 * save DC and you are Paralyzed until the start of your next turn. dnd5e sets a save DC when the
 * spell is used, so this activity's +2 goes on before the cast; the Paralyzed half is the feat's
 * separate "Foul Arcana: Paralyzed" activity for after it, since an Incapacitated caster would have
 * the cast refused under AC5e's blocking use rules. Both end on the caster's own next turn start
 * (sourceStart), which a reaction cast on another creature's turn also needs.
 */
export default class FoulArcana extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Before you cast a spell: +2 to its save DC; after the cast, use Foul Arcana: Paralyzed",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Foul Arcana: +2 Save DC",
        activityMatch: "Foul Arcana",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("2", 20, "system.bonuses.spell.dc"),
        ],
        options: {
          expiry: "sourceStart",
          description: "+2 to the save DC of the spell you are casting. Remove it once that spell is cast.",
        },
      },
    ];
  }

}
