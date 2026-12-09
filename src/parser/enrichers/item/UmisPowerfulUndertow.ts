import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";

/**
 * Umi's Powerful Undertow (Obojima: Tales from the Tall Grass): for 1 hour after drinking it, spells
 * you cast that produce or manipulate water are cast as if with a slot one level higher, and spells
 * that use water to deal damage deal an extra 2d12 Bludgeoning damage. Drink applies an effect with
 * that reminder (the upcast and extra damage are by hand), in place of the parse rolling the 2d12 at
 * a touched creature. Thrown instead, it summons three water elementals: the SRD summon table's
 * entry, which this extends to spend the potion.
 */
export default class UmisPowerfulUndertow extends SRDSummonItem {

  static DRINK = "Drink";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: UmisPowerfulUndertow.DRINK,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        damage: { parts: [] },
        duration: { value: "1", units: "hour", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    return (super.additionalActivities ?? []).map((activity) => ({
      ...activity,
      overrides: {
        ...activity.overrides,
        noConsumeTargets: false,
        addItemConsume: true,
        data: {
          ...activity.overrides?.data,
          target: {
            override: true,
            affects: { count: "1", type: "space", choice: false, special: "An unoccupied space within 30 feet" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          },
        },
      },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Umi's Powerful Undertow",
        activityMatch: UmisPowerfulUndertow.DRINK,
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Spells you cast that produce or manipulate water are cast as if using a spell slot one level higher, and spells that use water to deal damage deal an extra 2d12 Bludgeoning damage.",
        },
      },
    ];
  }

}
