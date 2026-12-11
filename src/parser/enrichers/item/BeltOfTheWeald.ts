import { optinSkillAdvantage, setItemCastDetails } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Belt of the Weald (Humblewood Tales): Advantage on Wisdom (Survival) checks in a forest (an AC5e
 * opt-in, or a disabled effect), ignoring difficult terrain in forests (described), and DDB's
 * Longstrider once per dawn, which targets only you.
 */
export default class BeltOfTheWeald extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSkillAdvantage(
      "Belt of the Weald",
      "sur",
      "A Wisdom (Survival) check in a forest",
      "Advantage on Wisdom (Survival) checks while in a forest. You ignore difficult terrain while moving through forests.",
    );
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Longstrider": {
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
      },
    });
  }

}
