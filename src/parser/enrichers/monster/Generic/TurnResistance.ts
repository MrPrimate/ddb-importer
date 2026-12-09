import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Advantage on saves against any effect that turns undead. AC5e can only see the triggering item and
 * activity, so the condition matches their names: the cleric's Turn Undead (a feature of its own on
 * 2014 imports, an activity of Channel Divinity on 2024 ones) and the paladin's Turn the Unholy.
 * Turn Immunity ("is immune to effects that turn undead") and the avatar of death's Turning Immunity
 * ("is immune to features that turn undead") succeed on those saves instead.
 */
export default class TurnResistance extends DDBEnricherData {

  static TURN_NAMES = ["turn undead", "turn the unholy"];

  static get condition(): string {
    const names = TurnResistance.TURN_NAMES.map((name) => `'${name}'`).join(", ");
    return `[${names}].some((turn) => String(item.name ?? '').toLowerCase().includes(turn) || String(activity.name ?? '').toLowerCase().includes(turn))`;
  }

  get #immune(): boolean {
    return (/\bimmune to (?:effects|features) that turn undead\b/i).test(this.ddbParser?.strippedHtml ?? "");
  }

  override get effects(): IDDBEffectHint[] {
    const immune = this.#immune;
    return [
      {
        options: {
          transfer: true,
          description: immune
            ? "Succeeds on saving throws against effects that turn undead (Turn Undead, Turn the Unholy)."
            : "Advantage on saving throws against effects that turn undead (Turn Undead, Turn the Unholy).",
        },
        name: this.name,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            TurnResistance.condition,
            20,
            immune ? "flags.automated-conditions-5e.save.success" : "flags.automated-conditions-5e.save.advantage",
          ),
        ],
      },
    ];
  }

}
