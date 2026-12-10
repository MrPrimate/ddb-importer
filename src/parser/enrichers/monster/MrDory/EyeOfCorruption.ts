import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * On a failed save the target "gains vulnerability to both necrotic and poison damage for 1
 * minute", after the damage is dealt.
 */
export default class EyeOfCorruption extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bgains vulnerability to both necrotic and poison damage for 1 minute\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Eye of Corruption: Vulnerable",
        options: {
          durationSeconds: 60,
          description: "Vulnerability to necrotic and poison damage. Apply after the damage on a failed save.",
        },
        changes: [C.damageVulnerabilityChange("necrotic"), C.damageVulnerabilityChange("poison")],
      },
    ];
  }

}
