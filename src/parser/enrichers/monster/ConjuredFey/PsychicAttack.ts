// import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class PsychicAttack extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "bonus",
      data: {
        range: rangePatch({ units: "ft", value: "5" }),
        attack: attackPatch({ ability: "", type: "ranged", classification: "spell" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 3,
              denomination: 12,
              types: ["psychic"],
            }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        noCreate: true,
        data: {
          img: "systems/dnd5e/icons/svg/statuses/frightened.svg",
        },
      },
    ];
  }
}
