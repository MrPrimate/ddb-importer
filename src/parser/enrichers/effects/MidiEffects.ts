import AutoEffects from "./AutoEffects";
import SRDEffects from "./SRDEffects";
import ChangeHelper from "./ChangeHelper";

export default class MidiEffects {

  static applyDefaultMidiFlags<T extends TAll5eItemDocuments>(document: T): T {
    if (AutoEffects.effectModules().midiQolInstalled) {
      foundry.utils.setProperty(document, "flags.midi-qol.removeAttackDamageButtons", "default");
      foundry.utils.setProperty(document, "flags.midiProperties.confirmTargets", "default");
    }
    return document;
  }

  static NO_REACTION_KEY = "flags.midi-qol.noReaction";

  static NO_REACTIONS_ICON = "systems/dnd5e/icons/svg/statuses/no-reactions.svg";

  /**
   * midi-qol for dnd5e 6.1 no longer reads `flags.midi-qol.noReaction`: a creature has no Reactions
   * while it carries dnd5e's No Reactions effect, which midi finds by its icon (dnd5e clears the
   * compendium source on an applied copy). On dnd5e 6.1+ an effect with the old flag drops it and
   * gets a No Reactions effect beside it, with the same duration and activity links; an effect that
   * did nothing else (AC5e's own no-reactions change aside) becomes the No Reactions effect itself.
   * Returns the effects with any additions placed after their source.
   */
  static addNoReactionsMarkers(effects: I5eEffectData[]): I5eEffectData[] {
    const uuid = SRDEffects.optionalUuid("conditions", "noReactions");
    if (!uuid) return effects;
    const result: I5eEffectData[] = [];
    for (const effect of effects) {
      result.push(effect);
      const changes = effect.system?.changes ?? [];
      if (!effect.system || !changes.some((change) => change.key === MidiEffects.NO_REACTION_KEY)) continue;
      effect.system.changes = changes.filter((change) => change.key !== MidiEffects.NO_REACTION_KEY);
      const ac5eNoReactions = ChangeHelper.ac5eNoReactionsChange();
      const onlyReactions = effect.system.changes.every((change) => change.key === ac5eNoReactions.key && change.value === ac5eNoReactions.value);
      if (onlyReactions && (effect.statuses ?? []).length === 0) {
        MidiEffects.#markNoReactions(effect, uuid);
        continue;
      }
      const marker = foundry.utils.deepClone(effect);
      marker._id = foundry.utils.randomID();
      marker.name = "No Reactions";
      marker.statuses = [];
      if (marker.system) marker.system.changes = [];
      (marker as { description?: string }).description = "You can't take Reactions.";
      MidiEffects.#markNoReactions(marker, uuid);
      result.push(marker);
    }
    return result;
  }

  static #markNoReactions(effect: I5eEffectData, uuid: string): void {
    effect.img = MidiEffects.NO_REACTIONS_ICON;
    foundry.utils.setProperty(effect, "_stats.compendiumSource", uuid);
  }

  static getMidiCEOnFlags(midiFlags: any = {}): any {
    foundry.utils.setProperty(midiFlags, "forceCEOff", false);
    foundry.utils.setProperty(midiFlags, "forceCEOn", true);
    return midiFlags;
  }

}
