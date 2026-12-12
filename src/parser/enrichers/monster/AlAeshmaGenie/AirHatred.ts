import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Air Hatred: Advantage on attack rolls against flying creatures, read by AC5e from the target's
 * dnd5e Flying status.
 */
export default class AirHatred extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Air Hatred",
        options: { transfer: true, description: "Advantage on attack rolls against creatures that are flying." },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("opponentActor.statuses.flying", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
      },
    ];
  }

}
