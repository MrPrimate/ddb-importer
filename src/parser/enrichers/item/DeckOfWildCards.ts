import DDBEnricherData from "../data/DDBEnricherData";
import RandomTableItem from "./_RandomTableItem";
import { attackPatch, damagePatch, durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * A thrown card is a Dexterity-based ranged spell attack; the suit drawn adds one row of the
 * table. Left to the prose parser, the item would be a save scraped from a single suit and no
 * attack at all.
 */
export default class DeckOfWildCards extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw Card",
      targetType: "creature",
      targetCount: 1,
      activationType: "action",
      activationCondition: "On a hit, roll the suit and resolve it using the table in the description",
      noConsumeTargets: true,
      noTemplate: true,
      noeffect: true,
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["slashing"] }),
      ],
      data: {
        attack: attackPatch({ ability: "dex", type: "ranged", classification: "spell" }),
        damage: damagePatch({ includeBase: false }),
        range: rangePatch({ units: "ft", value: "30", override: true }),
        duration: durationPatch({ units: "inst", value: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      RandomTableItem.tableRoll(
        "Suit",
        "1d4",
        "When a thrown card hits; resolve the suit using the table in the description",
      ),
    ];
  }

}
