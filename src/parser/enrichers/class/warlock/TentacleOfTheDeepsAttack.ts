import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../../data/ActivityShapes";

export default class TentacleOfTheDeepsAttack extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: {
          value: 10,
          long: null,
          units: "ft",
        },
        attack: attackPatch({ type: "melee", classification: "spell" }),
        // DDB flags the action with a Charisma modifier, but the tentacle deals a flat 1d8
        // (2d8 from 10th level) cold damage
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("The Fathomless")}.tentacle-of-the-deeps`,
              types: ["cold"],
            }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tentacle of the Deeps: Slowed",
        activityTypesMatch: ["attack"],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Speed reduced by 10 feet until the start of the warlock's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("-10", 20, "system.attributes.movement.speeds.walk"),
        ],
      },
    ];
  }

}
