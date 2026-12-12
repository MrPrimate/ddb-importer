import ChosenDamageType from "../Generic/ChosenDamageType";

/**
 * A monolith's weapon: the extra cold or fire die is the monolith's choice, and inside a fey court
 * or castle a failed Charisma save leaves the target invisible, silent and paralyzed for 1 minute
 * while an illusory double takes its place. One effect carries both conditions. The save names the
 * location in its activation and is kept off midi-qol's run-on-every-hit path, as most hits land
 * outside a fey court; the silence and the double are by hand.
 */
export default abstract class _FeyCourtWeapon extends ChosenDamageType {

  override get clearAutoEffects(): boolean {
    return true;
  }

  get feyCourt(): boolean {
    return (/\bbecome invisible, silent, and paralyzed for 1 minute\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.feyCourt) return [];
    return [
      {
        name: "Fey Court: Invisible and Paralyzed",
        statuses: ["Invisible", "Paralyzed"],
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: 60,
          description: "Only within a fey court or castle. Invisible, silent and paralyzed while an illusory double remains in its place. Repeat the save at the end of each turn, ending this and destroying the double on a success.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    if (!this.feyCourt) return;
    for (const activity of this.activities) {
      if (activity.type !== "save") continue;
      foundry.utils.setProperty(activity, "activation.condition", "The target is within a fey court or castle");
      foundry.utils.setProperty(activity, "midiProperties.otherActivityCompatible", false);
    }
  }

}
