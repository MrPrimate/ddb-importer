import DDBEnricherData from "../data/DDBEnricherData";

/** One creature gains +1 AC and Advantage on Stealth checks while the caster concentrates, as Shield of Faith. */
export default class VeilOfDusk extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Veil of Dusk",
        activityMatch: "Cast",
        options: {
          description: "+1 bonus to AC and Advantage on Dexterity (Stealth) checks.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
          DDBEnricherData.ChangeHelper.advantageSkillChange("ste"),
        ],
      },
    ];
  }

}
