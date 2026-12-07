import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Carla Cackletooth's Corruption Cocktail (Obojima: Tales from the Tall Grass): poured out, it
 * summons 10 corrupted muks, at your beck and call and under your control until destroyed. The
 * corrupted muk is the book's stat block, not an SRD one, so the summon carries a blank profile named
 * for it, as the Slime-in-a-Skull does.
 */
export default class CarlaCackletoothsCorruptionCocktail extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Pour Out",
      type: "summon",
      activationType: "action",
      activationCondition: "Pour the potion out: 10 corrupted muks appear, under your control until destroyed",
      overrideActivation: true,
      addItemConsume: true,
      noTemplate: true,
      data: {
        summon: { mode: "", prompt: true },
        profiles: [{ name: "Corrupted Muk", count: "10" }],
        match: { proficiency: false, attacks: false, saves: false, disposition: true },
        bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
        range: { value: "", units: "spec", special: "Where you pour the potion", override: true },
        duration: { value: "", units: "spec", special: "Until destroyed", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
