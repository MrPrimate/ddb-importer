import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Focus Circlet (The Griffon's Saddlebag: Book Two): a bonus to Constitution saves to maintain
 * concentration on a spell you cast equal to the spell's level, up to +3. With AC5e the bonus reads
 * the level of the spell you're concentrating on (its base level); without AC5e there is one
 * disabled effect per bonus to enable while concentrating on a spell of that level.
 */
export default class FocusCirclet extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "A bonus to Constitution saving throws to maintain concentration on a spell you cast equal to the spell's level, up to a maximum of +3.";
    const spell = "rollingActor.concentrationItem && rollingActor.concentrationItem.type === 'spell'";
    const levels = [
      { bonus: 1, condition: "rollingActor.concentrationItem.level === 1" },
      { bonus: 2, condition: "rollingActor.concentrationItem.level === 2" },
      { bonus: 3, condition: "rollingActor.concentrationItem.level >= 3" },
    ];
    return [
      {
        name: "Focus Circlet",
        ac5eOnly: true,
        ac5eChanges: levels.map(({ bonus, condition }) =>
          helper.ac5eChange(`bonus=${bonus}; ${spell} && ${condition}`, 20, "flags.automated-conditions-5e.concentration.bonus"),
        ),
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      ...levels.map(({ bonus }) => ({
        name: `Focus Circlet: +${bonus}`,
        ac5eNever: true,
        changes: [helper.unsignedAddChange(`${bonus}`, 20, "system.attributes.concentration.roll.bonus")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `${description} Enable this effect while concentrating on a spell of ${bonus === 3 ? "3rd level or higher" : bonus === 2 ? "2nd level" : "1st level"}.`,
        },
      })),
    ];
  }

}
