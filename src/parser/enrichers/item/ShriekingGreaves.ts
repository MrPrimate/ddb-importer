import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";

/**
 * Shrieking Greaves (The Book of Many Things): 3 charges, regaining 1d3 at dawn (the parse regained
 * all). A bonus action for a charge: +30 feet walking speed and Advantage on Dexterity saves for a
 * minute. Curse: Disadvantage on saves against the frightened condition (an AC5e flag), and whenever
 * you start your turn frightened, you and each creature within 10 feet make a DC 15 Constitution save
 * against 2d8 thunder, half on a success (Scream; the parse made this the bonus action).
 */
export default class ShriekingGreaves extends DDBEnricherData {

  static STRIDE = "Shrieking Stride";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: ShriekingGreaves.STRIDE,
      activationType: "bonus",
      activationCondition: "While wearing the greaves",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: { value: "1", units: "minute", special: "", override: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Scream", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "Cursed: whenever you start your turn frightened, you and each creature within 10 feet of you",
        save: { ability: ["con"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "thunder" })],
        onSave: "half",
        template: { type: "radius", size: "10", units: "ft", count: "", contiguous: false, width: "", height: "" },
        range: { value: null, units: "self" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Shrieking Stride",
        activityMatch: ShriekingGreaves.STRIDE,
        options: { transfer: false, durationSeconds: 60, description: "+30 feet walking speed and Advantage on Dexterity saving throws." },
        changes: [
          helper.unsignedAddChange("30", 20, "system.attributes.movement.speeds.walk"),
          helper.advantageAbilitySaveChange("dex"),
        ],
      },
      {
        name: "Shrieking Greaves: Curse",
        ac5eOnly: true,
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Disadvantage on saving throws against the frightened condition." },
        ac5eChanges: [helper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.disadvantage")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
