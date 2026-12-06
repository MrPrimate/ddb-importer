import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Advantage on saves against any effect that turns undead. AC5e can only see the triggering item and
 * activity, so the condition matches their names: the cleric's Turn Undead (a feature of its own on
 * 2014 imports, an activity of Channel Divinity on 2024 ones) and the paladin's Turn the Unholy.
 */
export default class TurnResistance extends DDBEnricherData {

  static TURN_NAMES = ["turn undead", "turn the unholy"];

  static get condition(): string {
    const names = TurnResistance.TURN_NAMES.map((name) => `'${name}'`).join(", ");
    return `[${names}].some((turn) => String(item.name ?? '').toLowerCase().includes(turn) || String(activity.name ?? '').toLowerCase().includes(turn))`;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        options: {
          transfer: true,
          description: "Advantage on saving throws against effects that turn undead (Turn Undead, Turn the Unholy).",
        },
        name: this.name,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            TurnResistance.condition,
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
      },
    ];
  }

}
