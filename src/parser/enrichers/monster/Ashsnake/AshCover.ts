import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Ash Cover: while burrowing in ash the ashsnake has Advantage on Dexterity (Stealth) checks and a
 * +4 bonus to its armor class, a disabled transfer effect to switch on while it is in ash.
 */
export default class AshCover extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ash Cover",
        options: {
          transfer: true,
          disabled: true,
          description: "Enable while the ashsnake is burrowing in ash: Advantage on Dexterity (Stealth) checks and +4 to AC.",
        },
        changes: [
          C.advantageSkillChange("ste"),
          C.unsignedAddChange("4", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
