import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Gametoy (Obojima: Tales from the Tall Grass): while attuned with a cartridge inserted you are
 * proficient in the cartridge's skill, and an action swaps cartridges. DDB has no attunement on it;
 * the skill differs per cartridge, so the proficiency is by hand. Swapping needs no attunement, and
 * dnd5e hides an activity of a required-attunement item until attuned when it requires magic.
 */
export default class Gametoy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Swap Cartridge",
      activationCondition: "While holding the Gametoy: remove, insert or swap a cartridge",
      data: {
        visibility: { requireMagic: false },
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.attunement", "required");
      },
    };
  }

}
