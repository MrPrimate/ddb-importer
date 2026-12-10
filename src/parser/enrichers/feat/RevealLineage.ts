import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "str", name: "Strength" },
  { key: "cha", name: "Charisma" },
];

/**
 * LotR Royalty Revealed, the Reveal Lineage action: up to twice your Proficiency Bonus friendly
 * creatures within 30 feet gain advantage on attack rolls and Charisma (Intimidation) checks and
 * immunity to Frightened until the end of your next turn, plus temporary hit points equal to your
 * choice of Strength or Charisma modifier (minimum 1), so there is one heal per ability. The
 * temporary hit points outlast the effect. Once per short or long rest.
 */
export default class RevealLineage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  #healing(ability: typeof ABILITIES[number]) {
    return DDBEnricherData.basicDamagePart({
      customFormula: `max(1, @abilities.${ability.key}.mod)`,
      types: ["temphp"],
    });
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityRevLifNe0",
      name: `Reveal Lineage (${ABILITIES[0].name})`,
      activationType: "bonus",
      addItemConsume: true,
      targetType: "ally",
      targetCount: "@prof * 2",
      data: {
        healing: this.#healing(ABILITIES[0]),
        duration: durationPatch({ units: "inst", override: true }),
        range: rangePatch({ units: "ft", value: "30", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ABILITIES.slice(1).map((ability) => ({
      duplicate: true,
      overrides: {
        name: `Reveal Lineage (${ability.name})`,
        data: { healing: this.#healing(ability) },
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Royalty Revealed",
        activityTypesMatch: ["heal"],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          description: "Advantage on attack rolls and Charisma (Intimidation) checks, and immune to the Frightened condition.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack"),
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("check", {
            conditions: { k: "roll.skill", o: "exact", v: "itm" },
          }),
          DDBEnricherData.ChangeHelper.conditionImmunityChange("frightened"),
        ],
      },
    ];
  }

}
