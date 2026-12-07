import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Advantage on saves against spells and magical effects. Limited Magic Immunity ("can't be affected
 * by spells of 6th level or lower unless it wishes to be. It has advantage on saving throws against
 * all other spells and magical effects") limits the AC5e advantage to spells cast above that level
 * and to other magic; its immunity stays a description. midi-qol's magicResistance flag has no level
 * limit, so that trait gets no midi twin and keeps the AC5e effect when midi is active too.
 */
export default class MagicResistance extends DDBEnricherData {

  /** The highest spell level a Limited Magic Immunity is immune to. */
  get #immuneLevel(): number | null {
    const match = (/\bspells of (\d+)(?:st|nd|rd|th) level or lower\b/i).exec(this.ddbParser?.strippedHtml ?? "");
    return match ? Number(match[1]) : null;
  }

  override get effects(): IDDBEffectHint[] {
    const immuneLevel = this.#immuneLevel;
    const midi: IDDBEffectHint[] = immuneLevel !== null ? [] : [
      {
        options: {
          transfer: true,
        },
        name: this.name,
        midiOnly: true,
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 5, "flags.midi-qol.magicResistance.all"),
        ],
      },
    ];
    return [
      ...midi,
      {
        options: {
          transfer: true,
        },
        name: this.name,
        ac5eOnly: true,
        midiNever: immuneLevel === null,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            immuneLevel === null
              ? "isSpell || isMagical"
              : `(isSpell && castingLevel > ${immuneLevel}) || (!isSpell && isMagical)`,
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
      },
    ];
  }

}
