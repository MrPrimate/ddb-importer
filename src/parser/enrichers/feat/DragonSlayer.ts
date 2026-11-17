import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Dragon-Slayer: advantage on attack rolls against Large or larger creatures. DDB's advantage
 * modifiers are restricted to that size and emit nothing; a dnd5e rule cannot see the target, so
 * with AC5e the advantage is applied from the target's size.
 */
export default class DragonSlayer extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dragon-Slayer",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "['lg', 'huge', 'grg'].includes(opponentActor.traits.size)",
            20,
            "flags.automated-conditions-5e.attack.advantage",
          ),
        ],
      },
    ];
  }

}
