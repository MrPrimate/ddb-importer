import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";

/**
 * Hazewind Cape (Monsters of Drakkenheim): Advantage on saving throws against the Charmed and
 * Frightened conditions while worn. AC5e grants it on a save whose rider statuses include either
 * condition, and offers it as an opt-in on any other save (a save to end the condition carries no
 * rider, and statuses DAE applies by macro are not collected); without AC5e it is a disabled
 * effect to enable for such a save.
 */
export default class HazewindCape extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const name = "Hazewind Cape";
    const description = "Advantage on saving throws against the Charmed and Frightened conditions while you wear the cape.";
    const [ac5e, fallback] = optinSaveAdvantage(name, "A save against the Charmed or Frightened condition", description);
    return [
      {
        ...ac5e,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.charmed || riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(
            `optin; name=${name}; description=A save to avoid or end the Charmed or Frightened condition; !riderStatuses.charmed && !riderStatuses.frightened`,
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
      },
      fallback,
    ];
  }

}
