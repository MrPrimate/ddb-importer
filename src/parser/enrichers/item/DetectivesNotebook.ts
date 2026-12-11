import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, optinSkillAdvantage, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, instantDuration } from "../data/ActivityShapes";

/**
 * Detective's Notebook (The Griffon's Saddlebag: Book Two): +1 to Investigation and Insight checks
 * (DDB's), and Advantage on one after 10 minutes spent investigating its subject while writing notes
 * (an AC5e opt-in per skill, or disabled effects without AC5e). An action casts comprehend
 * languages, detect thoughts or locate object (DC 13), sharing one use a dawn; each further cast
 * before dawn has a cumulative 20 percent chance to tear the book apart (by hand).
 */
export default class DetectivesNotebook extends DDBEnricherData {

  static SPELLS = ["Comprehend Languages", "Detect Thoughts", "Locate Object"];

  override get activity(): IDDBActivityData {
    return {
      name: "Take Notes",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "Spend at least 10 minutes investigating or interacting with the subject of an Investigation or Insight check while writing notes in the book: you make that check with Advantage",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSkillAdvantage(
        "Detective's Notebook: Investigation Notes",
        "inv",
        "Investigation check after 10 minutes taking notes on its subject",
        "Advantage on an Intelligence (Investigation) check after spending 10 minutes investigating its subject while writing notes in the book.",
      ),
      ...optinSkillAdvantage(
        "Detective's Notebook: Insight Notes",
        "ins",
        "Insight check after 10 minutes taking notes on its subject",
        "Advantage on a Wisdom (Insight) check after spending 10 minutes interacting with its subject while writing notes in the book.",
      ),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, DetectivesNotebook.SPELLS.map((spell) => ({ spell, charges: 1, dc: 13 })));
    const condition = "After the day's use you can still cast before the next dawn (untick the consumption): first roll d100 against a cumulative 20 percent per extra cast; on a failure the book tears apart, is destroyed and the spell fails";
    setItemCastDetails(this.data, Object.fromEntries(DetectivesNotebook.SPELLS.map((spell) => [spell, { activation: actionActivation(condition) }])));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
