import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Snow Visor (Northlands Worldbook): Immunity to snow blindness, and Disadvantage on Wisdom
 * (Perception) checks that rely on sight (an AC5e opt-in; without AC5e a disabled effect to enable
 * for such a check).
 */
export default class SnowVisor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Immunity to snow blindness, but Disadvantage on Wisdom (Perception) checks relating to sight.";
    return [
      {
        name: "Snow Visor",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; skill.prc; name=Snow Visor; description=A Perception check relying on sight", 20, "flags.automated-conditions-5e.skill.disadvantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Snow Visor",
        ac5eNever: true,
        changes: [helper.disadvantageSkillChange("prc")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a Perception check relying on sight.` },
      },
    ];
  }

}
