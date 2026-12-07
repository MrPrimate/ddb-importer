import DDBEnricherData from "../data/DDBEnricherData";

/** Potion of Heal (Grim Hollow Campaign Guide): you regain all your Hit Points. */
export default class PotionOfHeal extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@attributes.hp.max", types: ["healing"] }),
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
