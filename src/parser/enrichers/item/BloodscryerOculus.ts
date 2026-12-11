import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityActivation, bonusActivation } from "../data/ActivityShapes";

/**
 * Bloodscryer Oculus (The Griffon's Saddlebag: Book One): sight through visual obscurity and
 * darkness within 60 feet, or 60 more feet of darkvision (DDB's), and Advantage on Wisdom
 * (Perception) checks that rely on sight (an AC5e opt-in, else a disabled effect). Casts hunter's
 * mark (the level 3 version), locate creature and scrying once per dawn each (DDB's casts), none
 * needing Concentration, against creatures whose blood you can see.
 */
export default class BloodscryerOculus extends DDBEnricherData {

  // DDB's passive-line utility keeps the 60-foot sight radius as a template it would prompt for
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Bloodscryer Oculus: Keen Sight",
      "prc",
      "A Wisdom (Perception) check that relies on sight",
      "Advantage on Wisdom (Perception) checks that rely on sight.",
    );
  }

  static CONDITION = "While wearing the goggles, without Concentration: it can target only creatures whose blood you can see";

  // each keeps its own casting time, which the override carrying the condition replaces
  static CASTS = [
    { spell: "Hunter's Mark", activation: bonusActivation(`The level 3 version. ${this.CONDITION}`), level: 3 },
    { spell: "Locate Creature", activation: actionActivation(this.CONDITION) },
    { spell: "Scrying", activation: activityActivation({ type: "minute", value: 10, condition: this.CONDITION }) },
  ];

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(BloodscryerOculus.CASTS.map(({ spell, ...details }) => [
      spell,
      { ...details, ignoreProperties: ["concentration"] },
    ])));
  }
}
