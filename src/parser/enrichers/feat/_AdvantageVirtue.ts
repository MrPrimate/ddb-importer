import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR virtues that let you roll an ability check, attack roll or saving throw with advantage a
 * Proficiency Bonus number of times per long rest while a circumstance holds (darkness, being
 * outside, not miserable). DDB ships the uses and a description activity, both kept. With AC5e the
 * advantage is an opt-in on every d20 roll that spends a use; whether the circumstance holds is
 * left to the player ticking it.
 */
export default abstract class _AdvantageVirtue extends DDBEnricherData {

  /** The opt-in's label in the roll dialog. */
  abstract get virtueName(): string;

  /** When the virtue can be used, shown as the opt-in's tooltip. */
  abstract get virtueCircumstance(): string;

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // the same-name DDB action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    return [
      {
        name: this.virtueName,
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `optin; usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}; name=${this.virtueName}; description=${this.virtueCircumstance}`,
            20,
            "flags.automated-conditions-5e.d20.advantage",
          ),
        ],
      },
    ];
  }

}
