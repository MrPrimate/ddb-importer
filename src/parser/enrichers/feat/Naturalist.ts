import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dr Dhrolin's Naturalist. Both Survival benefits only apply to some checks (identifying remains,
 * tracking a beast), which nothing in the roll marks. Taxonomist's minimum of 10 is an AC5e
 * opt-in, or a toggle on the Survival minimum without AC5e. Fieldwork's Expertise is a toggle on
 * the Survival proficiency. Functional Morphology is DDB's action.
 */
export default class Naturalist extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const taxonomist = "A roll of 1 to 9 on a Survival check to identify the remains of a beast, plant, or humanoid counts as a 10.";
    const passive = {
      transfer: true,
      durationSeconds: null,
      expiry: null,
    };
    return [
      {
        name: "Taxonomist",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "modifier=min10; optin; name=Taxonomist; description=Identifying the remains of a beast, plant, or humanoid; skill.sur",
            20,
            "flags.automated-conditions-5e.skill.modifier",
          ),
        ],
        options: { ...passive, description: taxonomist },
      },
      {
        name: "Taxonomist",
        ac5eNever: true,
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "system.skills.sur.roll.min"),
        ],
        options: { ...passive, disabled: true, description: `${taxonomist} Enable this effect for those checks.` },
      },
      {
        name: "Fieldwork: Tracking a Beast",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("2", 20, "system.skills.sur.value"),
        ],
        options: {
          ...passive,
          disabled: true,
          description: "Expertise in Survival checks to track a beast. Enable this effect for those checks.",
        },
      },
    ];
  }

}
