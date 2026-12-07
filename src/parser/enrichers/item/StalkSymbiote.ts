import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Stalk Symbiote (Grim Hollow Campaign Guide): Advantage on Wisdom (Perception) checks (DDB's), and
 * with at least Stage 1 of the Aberrant Horror Transformation, Blindsight 10 feet: a disabled effect
 * to enable at that stage, in place of DDB's unconditional one.
 */
export default class StalkSymbiote extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Stalk Symbiote: Symbiotic Senses",
        changes: [helper.advantageSkillChange("prc")],
        options: { transfer: true, description: "Advantage on Wisdom (Perception) checks, and you don't have Disadvantage on Initiative rolls when surprised." },
      },
      {
        name: "Stalk Symbiote: Aberrant Power",
        changes: [helper.upgradeChange("10", 20, "system.attributes.senses.ranges.blindsight")],
        options: {
          transfer: true,
          disabled: true,
          description: "Blindsight with a range of 10 feet. Enable this effect once you have reached at least Stage 1 of the Aberrant Horror Transformation.",
        },
      },
    ];
  }

}
