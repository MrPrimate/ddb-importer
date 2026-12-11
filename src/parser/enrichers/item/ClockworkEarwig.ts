import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Clockwork Earwig (The Griffon's Saddlebag: Book Two): worn as an ear cuff it records and replays
 * up to a minute of sound (description only), gives Advantage on Perception checks that rely on
 * hearing (an AC5e opt-in, or a disabled effect without AC5e), and once per dawn casts comprehend
 * languages with an action and its command word, ending early if the earwig is removed.
 */
export default class ClockworkEarwig extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Clockwork Earwig: Keen Hearing",
      "prc",
      "Perception check that relies on hearing",
      "You have Advantage on Wisdom (Perception) checks that rely on hearing.",
    );
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Comprehend Languages": {
        activation: actionActivation("Speak the earwig's command word; the spell ends early if you remove the earwig"),
      },
    });
  }

}
