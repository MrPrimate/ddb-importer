import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Ring of the Sky Hunter (Humblewood Tales): 3 charges, 1d3 at dawn (DDB gave no recovery). Stooping
 * Talons spends any number of charges on an attack at +7 against a creature within 60 feet, 2d8
 * piercing per charge. Raising Talons spends 1 to 3 on DDB's DC 15 Strength save: a Large or smaller
 * creature is grappled and lifted 20 feet per charge for a round per charge, repeating the save at the
 * end of each of its turns. DDB's parse rolled the piercing damage on the save.
 */
export default class RingOfTheSkyHunter extends DDBEnricherData {

  static RAISE = "Raising Talons";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Stooping Talons",
      activationType: "action",
      activationCondition: "Spend any number of charges: spectral talons dive at a creature you can see within 60 feet",
      overrideActivation: true,
      flatAttack: "7",
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      noeffect: true,
      data: {
        attack: { ability: "none", type: { value: "ranged", classification: "weapon" } },
        // attacks skip the default attunement gate, but this one is all magic
        visibility: { requireMagic: true },
        range: { value: "60", units: "ft", special: "", override: true },
        duration: instantDuration(),
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["piercing"], scalingNumber: 2 })] },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(RingOfTheSkyHunter.RAISE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Spend 1 to 3 charges: spectral talons grapple a Large or smaller creature you can see and lift it 20 feet per charge. A willing target needs no save. The grapple lasts 1 round per charge; the target repeats the save at the end of each of its turns, falling if it breaks free",
        save: { ability: ["str"], formula: "15", calculation: "" },
        range: { value: "60", units: "ft" },
        charges: "1",
        scalingMax: "3",
        // the applied Grappled takes the scaled activity's duration: a round per charge spent
        data: { duration: activityDuration({ units: "round", value: "@scaling" }) },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ring of the Sky Hunter: Raised",
        activityMatch: RingOfTheSkyHunter.RAISE,
        statuses: ["Grappled"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Grappled by spectral talons and lifted 20 feet into the air per charge spent, for 1 round per charge. Repeat the Strength save at the end of each of your turns, breaking free on a success." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
