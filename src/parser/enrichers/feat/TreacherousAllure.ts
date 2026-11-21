import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * Treacherous Allure: Charm Person is DDB's spell grant. Inevitable Betrayal's Advantage on attacks
 * against Charmed creatures needs the target's conditions, which only AC5e reads at the roll.
 */
export default class TreacherousAllure extends Generic {

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Inevitable Betrayal",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Advantage on attack rolls against creatures with the Charmed condition.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("opponentActor.statuses.charmed", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
      },
    ];
  }

}
