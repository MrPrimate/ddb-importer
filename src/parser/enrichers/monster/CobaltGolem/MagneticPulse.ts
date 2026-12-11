import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A creature failing the save is pulled next to the golem and then falls prone; the pull is by
 * hand, the Prone condition goes on the save.
 */
export default class MagneticPulse extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bor be pulled\b[^.]*\bthen fall prone\b/i).test(this.text)) return [];
    return [{ name: "Magnetic Pulse: Prone", statuses: ["Prone"], activityTypesMatch: ["save"] }];
  }

}
