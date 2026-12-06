import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A Beast's collar with a +1 to +3 bonus by rarity (The Pugilist Class: Spiked Collar, Studded Collar),
 * read from the record name. The bonus is a transfer effect for the Beast that wears it; DDB gave none.
 * Each change is conditioned on the wearer being a Beast, so a character carrying the collar for their
 * companion gains nothing (a character's creature type comes from its species, Humanoid by default).
 */
export default abstract class BeastCollar extends DDBEnricherData {

  get bonus(): string {
    return (/\+(\d)/).exec(this.ddbParser?.originalName ?? this.data.name)?.[1] ?? "1";
  }

  abstract get collarName(): string;

  abstract get benefit(): string;

  abstract collarChanges(bonus: string): IActiveEffectChangeData[];

  static BEAST_FILTER: IEffectChangeFilter = { k: "details.type.value", o: "exact", v: "beast" };

  override get effects(): IDDBEffectHint[] {
    const beast = DDBEnricherData.ChangeHelper.conditions(BeastCollar.BEAST_FILTER);
    return [
      {
        name: this.collarName,
        changes: this.collarChanges(`+${this.bonus}`).map((change) => ({ ...change, conditions: beast })),
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `A Beast wearing the collar gains a +${this.bonus} bonus to ${this.benefit}.`,
        },
      },
    ];
  }

}
