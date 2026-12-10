import { applyNativeExpiry } from "../../effects/EffectExpiryHelpers";
import MidiEffects from "../../effects/MidiEffects";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The target bows until the end of its next turn, and "until this bow ends" its speed is 0 and it
 * can't take actions or reactions, which is the Incapacitated condition. The parser reads the speed
 * and reactions from the second sentence, which names no duration of its own, so their effect (and
 * the No Reactions marker midi's build splits off it) takes the bow's.
 */
export default class ForcedObedience extends _MonsterFeatureSupport {

  override async cleanup(): Promise<void> {
    if (!(/\bor bow until the end of its next turn\b/i).test(this.text)) return;
    const effects: I5eEffectData[] = this.document.effects ?? [];
    for (const effect of effects) {
      const marker = effect.img === MidiEffects.NO_REACTIONS_ICON;
      if (!marker && !(effect.name ?? "").startsWith(`${this.key}:`)) continue;
      applyNativeExpiry(effect, "targetEnd");
      if (!marker && (/\bcan't take actions or reactions\b/i).test(this.text)) {
        effect.statuses = [...new Set([...(effect.statuses ?? []), "incapacitated"])];
      }
    }
  }

}
