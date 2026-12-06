import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Wandering Eye (Exploring Eberron), a daelkyr symbiont. Third Eye adds 1d4 to Wisdom (Perception)
 * and Intelligence (Investigation) checks involving sight: an AC5e opt-in on each skill, and without
 * AC5e a disabled transfer effect per skill to enable for a qualifying check (DDB added the 1d4 to
 * every Perception and Investigation check). Always Vigilant, Periscopic Vision and the symbiont's
 * attachment are described.
 */
export default class WanderingEye extends DDBEnricherData {

  static NAME = "Wandering Eye: Third Eye";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "When you make a Wisdom (Perception) or Intelligence (Investigation) check involving sight, you can roll 1d4 and add the number rolled to the check.";
    return [
      {
        name: WanderingEye.NAME,
        ac5eOnly: true,
        ac5eChanges: ["prc", "inv"].map((skill) =>
          helper.ac5eChange(`bonus=1d4; optin; skill.${skill}; name=${WanderingEye.NAME}; description=A check involving sight`, 20, "flags.automated-conditions-5e.check.bonus"),
        ),
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      ...["prc", "inv"].map((skill) => ({
        name: `${WanderingEye.NAME} (${skill === "prc" ? "Perception" : "Investigation"})`,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("1d4", 20, `system.skills.${skill}.roll.bonus`)],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
      })),
    ];
  }

}
