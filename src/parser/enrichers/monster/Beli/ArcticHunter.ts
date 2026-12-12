import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Arctic Hunter: Advantage on Dexterity (Stealth) checks to hide and on sight-based Wisdom
 * (Perception) checks in snowy terrain, a disabled transfer effect to switch on there.
 */
export default class ArcticHunter extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Arctic Hunter",
        options: {
          transfer: true,
          disabled: true,
          description: "Enable in snowy terrain: Advantage on Dexterity (Stealth) checks to hide and on Wisdom (Perception) checks that rely on sight.",
        },
        changes: [C.advantageSkillChange("ste"), C.advantageSkillChange("prc")],
      },
    ];
  }

}
