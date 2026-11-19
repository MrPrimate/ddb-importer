import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Feats whose limited uses each grant something on a roll the player is making (Advantage, or a
 * bonus), such as "when you make a Perception check you can give yourself Advantage, a Proficiency
 * Bonus number of times per Long Rest". DDB ships the uses and a description activity, both kept.
 * With AC5e the benefit is an opt-in on the matching rolls that spends one of the feat's uses.
 */
export default abstract class _UsesOptin extends DDBEnricherData {

  /** The opt-in's label in the roll dialog, and the effect name. */
  abstract get optinName(): string;

  /** The opt-in's tooltip and the effect description. Kept free of commas and semicolons, which AC5e parses. */
  abstract get optinDescription(): string;

  /**
   * The AC5e flags the opt-in sits on, each with the keywords that narrow it: the flag after
   * `flags.automated-conditions-5e.` ("skill.advantage") and the extra keywords ("skill.prc",
   * "bonus=@prof; ability.str"), and optionally a label of its own for a feat offering several
   * opt-ins at once (one per ability), each still spending the feat's uses.
   */
  abstract get optinFlags(): { flag: string; keywords: string; name?: string }[];

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // a same-name DDB action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    const optin = (name: string) =>
      `optin; usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}; name=${name}; description=${this.optinDescription}`;
    return [
      {
        name: this.optinName,
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: this.optinDescription,
        },
        ac5eChanges: this.optinFlags.map(({ flag, keywords, name }) =>
          DDBEnricherData.ChangeHelper.ac5eChange(`${keywords}; ${optin(name ?? this.optinName)}`, 20, `flags.automated-conditions-5e.${flag}`),
        ),
      },
    ];
  }

}
