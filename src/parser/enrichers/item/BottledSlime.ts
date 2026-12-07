import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Bottled Slime (Obojima: Tales from the Tall Grass): thrown to an unoccupied space within 30 feet,
 * it shatters and a soda slime appears there, acting of its own volition. The soda slime is the
 * book's stat block, not an SRD one, so the summon carries a blank profile named for it, as the
 * Slime-in-a-Skull does.
 */
export default class BottledSlime extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      type: "summon",
      activationType: "action",
      activationCondition: "Throw the potion to an unoccupied space: the soda slime acts of its own volition, not under your control",
      overrideActivation: true,
      addItemConsume: true,
      noTemplate: true,
      data: {
        summon: { mode: "", prompt: true },
        profiles: [{ name: "Soda Slime", count: "1" }],
        match: { proficiency: false, attacks: false, saves: false, disposition: false },
        bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
        range: { value: "30", units: "ft", special: "", override: true },
        duration: { value: "", units: "spec", special: "Until it is destroyed", override: true },
      } as Partial<I5eActivity>,
    };
  }

}
