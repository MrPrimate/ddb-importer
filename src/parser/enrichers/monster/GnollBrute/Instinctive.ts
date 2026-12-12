import DDBEnricherData from "../../data/DDBEnricherData";
import ConditionSaveAdvantage from "../Generic/ConditionSaveAdvantage";

/**
 * Instinctive: save Advantage against Charmed and Frightened (the generic's AC5e effect) and
 * Advantage on initiative, a native roll mode that needs no module. Acting while surprised is by
 * hand.
 */
export default class Instinctive extends ConditionSaveAdvantage {

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        name: `${this.name}: Initiative`,
        options: {
          transfer: true,
          description: "Advantage on initiative rolls.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageInitiativeChange(),
        ],
      },
    ];
  }

}
