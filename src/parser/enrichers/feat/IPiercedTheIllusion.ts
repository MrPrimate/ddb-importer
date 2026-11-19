import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cthulhu by Torchlight I Pierced the Illusion. DDB's Subtle Interrogation modifier (advantage on
 * Insight against creatures you are speaking with) is restricted and emits nothing. With AC5e it is
 * an opt-in in the Insight roll dialog; without it a disabled toggle. Clear Senses, Ear for
 * Falsehood and Subtle Interrogation are DDB's actions.
 */
export default class IPiercedTheIllusion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Subtle Interrogation";
    const description = "Advantage on Insight checks made against creatures that you are speaking with.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `optin; skill.ins; name=${name}; description=Against a creature you are speaking with`,
            20,
            "flags.automated-conditions-5e.skill.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description,
        },
      },
      {
        name,
        ac5eNever: true,
        changes: [
          DDBEnricherData.ChangeHelper.rollModeChange("system.skills.ins.roll.mode", DDBEnricherData.ChangeHelper.ADVANTAGE),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `${description} Enable this effect for an Insight check against a creature you are speaking with.`,
        },
      },
    ];
  }

}
