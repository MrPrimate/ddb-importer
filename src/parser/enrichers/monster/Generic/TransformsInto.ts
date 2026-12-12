import RisesUnderControl from "./RisesUnderControl";

/**
 * "Failure: The target dies. After one minute, the target transforms into a Sovereign Ooze Vassal,
 * unless it is restored to life": the victim becomes the named creature, as the rise generic's
 * "becomes a Werewolf under the DM's control" does, so a summon of it sits beside the save. Only
 * the target transforming is read: "the naga transforms into a Medium snake" is the monster's own
 * shape change.
 */
export default class TransformsInto extends RisesUnderControl {

  // a linked creature reads "slug name;Label" (monsterLinksToResidue)
  static TRANSFORMS = /\bthe target transforms into an? (?:([a-z][\w' -]*?);)?([A-Z][\w'’-]*(?: [A-Z][\w'’-]*){0,4})\b/;

  static override matches(text: string): boolean {
    return TransformsInto.TRANSFORMS.test(text);
  }

  override get rises(): { name: string; verb: "become" | "rise"; sentence: string; ddbId?: number }[] {
    const { text, ids } = this.linked;
    const match = TransformsInto.TRANSFORMS.exec(text);
    if (!match) return [];
    // a transformation printed under a save's Failure label keeps that label as its prerequisite
    const failure = text.lastIndexOf("Failure:", match.index);
    const stop = text.lastIndexOf(". ", match.index);
    const from = failure !== -1 && failure > text.lastIndexOf("Success:", match.index)
      ? failure
      : stop === -1 ? 0 : stop + 2;
    const end = text.indexOf(".", match.index + match[0].length);
    const [, slug, name] = match;
    const quoted = text.slice(from, end === -1 ? undefined : end + 1).trim();
    const sentence = slug ? quoted.replace(`${slug};`, "") : quoted;
    const ddbId = ids.get((slug ?? name).toLowerCase());
    return [{ name, verb: "become", sentence, ...(ddbId ? { ddbId } : {}) }];
  }

}
