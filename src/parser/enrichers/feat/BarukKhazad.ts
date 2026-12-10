import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../data/ActivityShapes";

const ABILITIES = [
  { key: "str", name: "Strength" },
  { key: "cha", name: "Charisma" },
];

/**
 * LotR Baruk Khazâd!: a bonus action battle-cry. Each hostile creature within 30 feet makes a
 * Charisma (Intimidation) check against 8 + Proficiency Bonus + your choice of Strength or Charisma
 * modifier, so there is one check activity per ability. A failure leaves it Frightened until the
 * end of your next turn, and attacks against it have advantage (AC5e). Once per short or long rest.
 */
export default class BarukKhazad extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  #check(ability: typeof ABILITIES[number]) {
    return { ability: "cha", associated: ["itm"], dc: { calculation: ability.key, formula: "" } };
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityBarKhfNe0",
      name: `Baruk Khazâd! (${ABILITIES[0].name})`,
      activationType: "bonus",
      addItemConsume: true,
      targetType: "enemy",
      data: {
        check: this.#check(ABILITIES[0]),
        duration: durationPatch({ units: "inst", override: true }),
        range: rangePatch({ units: "ft", value: "30", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ABILITIES.slice(1).map((ability) => ({
      duplicate: true,
      overrides: {
        name: `Baruk Khazâd! (${ability.name})`,
        data: { check: this.#check(ability) },
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Baruk Khazâd!: Frightened",
        activityTypesMatch: ["check"],
        statuses: ["frightened"],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          description: "Frightened of the dwarf until the end of its next turn. Attack rolls against you have advantage.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      },
    ];
  }

}
