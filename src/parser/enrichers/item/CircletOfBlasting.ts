import DDBEnricherData from "../data/DDBEnricherData";
import { castSpellPatch } from "../data/ActivityShapes";

export default class CircletOfBlasting extends DDBEnricherData {

  override async customFunction({ name, activity } : ICustomFunctionOptions) {
    if (name === "Scorching Ray" && activity) {
      let data = activity.data as I5eCastActivity;
      const update = {
        spell: castSpellPatch({ challengeAttack: "5", challengeOverride: true }),
      } as Partial<I5eCastActivity>;
      data = foundry.utils.mergeObject(data, update) as I5eCastActivity;
      activity.data = data;
    }
  }

}
