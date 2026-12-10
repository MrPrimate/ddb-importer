import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Potion of Polychromy (Descent into the Lost Caverns of Tsojcanth): for 1 hour you and what you
 * carry turn any colours you choose as a bonus action; mimicking your surroundings gives Advantage on
 * Dexterity (Stealth) checks until you change colour. DDB's modifier gave the Advantage outright and
 * aimed the drink at another creature. Drinking applies the hour's Polychromy effect, with AC5e a
 * Stealth opt-in; without AC5e the Drink card also offers Blending In, the Advantage for at most the
 * hour, to apply while you match your surroundings and delete when you change colour (the last dose is
 * deleted on drinking, so it cannot sit on an activity of its own).
 */
export default class PotionOfPolychromy extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Rainbow-hued for 1 hour; as a bonus action you can turn any colours you choose. While your colours mimic your surroundings you have Advantage on Dexterity (Stealth) checks.";
    return [
      {
        name: "Polychromy",
        activityMatch: "Drink",
        ac5eChanges: [
          helper.ac5eChange("optin; skill.ste; name=Polychromy; description=Your colours mimic your surroundings", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
        options: { transfer: false, durationSeconds: 3600, description },
      },
      {
        name: "Polychromy: Blending In",
        activityMatch: "Drink",
        ac5eNever: true,
        changes: [helper.rollModeChange("system.skills.ste.roll.mode", helper.ADVANTAGE)],
        options: { transfer: false, durationSeconds: 3600, description: "Advantage on Dexterity (Stealth) checks while your colours mimic your surroundings: apply it from the Drink card when you blend in, and delete it when you change colour." },
      },
    ];
  }

}
