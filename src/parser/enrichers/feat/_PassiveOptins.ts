import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Feats whose benefits are Advantage (or similar) on rolls only in a circumstance the importer
 * cannot see: outdoors, against Vikings, after a jump. DDB's modifiers for them are restricted and
 * emit nothing. With AC5e each becomes an opt-in on the matching rolls, carried by one transfer
 * effect per feat; DDB's actions and other effects are kept.
 */
export default abstract class _PassiveOptins extends DDBEnricherData {

  /** The effect's name. */
  abstract get effectName(): string;

  /** The effect's description, read without AC5e too. */
  abstract get effectDescription(): string;

  /**
   * Each opt-in: the flag after `flags.automated-conditions-5e.`, its label and tooltip (kept free of
   * commas and semicolons, which AC5e parses), and the keywords that narrow it ("skill.ste").
   */
  abstract get optins(): { flag: string; name: string; description: string; keywords?: string }[];

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // a same-name DDB action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    return [
      {
        name: this.effectName,
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: this.effectDescription,
        },
        ac5eChanges: this.optins.map(({ flag, name, description, keywords }) => DDBEnricherData.ChangeHelper.ac5eChange(
          `optin; name=${name}; description=${description}${keywords ? `; ${keywords}` : ""}`,
          20,
          `flags.automated-conditions-5e.${flag}`,
        )),
      },
    ];
  }

}
