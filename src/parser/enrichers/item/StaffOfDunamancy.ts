import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Staff of Dunamancy (Explorer's Guide to Wildemount): 10 charges, 1d6 + 4 back at dawn (DDB's uses;
 * expending the last risks a d20 roll of 1 destroying it). An action casts fortune's favor (2
 * charges), pulse wave (3) or gravity sinkhole (4) with the wielder's own spell save DC and attack
 * bonus. New Possibility turns a failed save against a spell that targets only the wielder into a
 * success, once per dawn.
 */
export default class StaffOfDunamancy extends DDBEnricherData {

  static SPELLS: Record<string, number> = {
    "Fortune's Favor": 2,
    "Pulse Wave": 3,
    "Gravity Sinkhole": 4,
  };

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("New Possibility", {
        condition: "You fail a saving throw against a spell that targets only you while holding the staff: you succeed instead",
        period: "dawn",
      }),
      ...Object.entries(StaffOfDunamancy.SPELLS)
        .filter(([spell]) => !shipped.includes(spell))
        .map(([spell, charges]) => itemCast(spell, { charges })),
    ];
  }

  // the charges are set outright: the per-spell item path clears the item's uses when New
  // Possibility's "until the next dawn" reads as a per-spell limit; New Possibility has its own use
  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d6 + 4" }]),
      retainActivityUseSpent: true,
    };
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, Object.entries(StaffOfDunamancy.SPELLS).map(([spell, charges]) => ({ spell, charges })));
    // "use an action to expend 2 or more of its charges to cast": fortune's favor takes a minute
    setItemCastDetails(data, Object.fromEntries(Object.keys(StaffOfDunamancy.SPELLS).map((spell) => [
      spell,
      { activation: { type: "action", value: 1, condition: "While holding the staff" } },
    ])));
  }

}
