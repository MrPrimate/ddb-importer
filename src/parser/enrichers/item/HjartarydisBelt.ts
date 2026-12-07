import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Hjartarydi's Belt (Northlands Worldbook): Advantage on saving throws against the Charmed and
 * Frightened conditions (AC5e: automatic on a save whose rider statuses include either, an opt-in on
 * a save to end one; without AC5e a disabled effect to enable for such a save).
 */
export default class HjartarydisBelt extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on saving throws against the Charmed and Frightened conditions.";
    return [
      {
        name: "Hjartarydi's Belt",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("riderStatuses.charmed || riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
          helper.ac5eChange(
            "optin; name=Hjartarydi's Belt; description=A saving throw to end the Charmed or Frightened condition; (rollingActor.statuses.charmed || rollingActor.statuses.frightened) && !riderStatuses.charmed && !riderStatuses.frightened",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Hjartarydi's Belt",
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for such a save.` },
      },
    ];
  }

}
