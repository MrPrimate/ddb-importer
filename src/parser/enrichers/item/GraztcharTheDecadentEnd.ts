import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Graz'tchar, the Decadent End (Tal'Dorei Campaign Setting Reborn): a +3 greatsword (DDB's). Corrosive
 * Submission: a hit on a creature with an Intelligence of 4 or higher deals an extra 3d6 acid (DDB's
 * restricted attack) and forces a DC 17 Charisma save or Charmed by you for 1 hour; attacking it again
 * while so charmed deals 10d6 acid instead (DDB's second restricted attack) and ends the charm. A
 * success or the charm's end makes it immune for 24 hours. The acid appears radiant. If its wielder
 * disobeys it, the sword can force a DC 17 Charisma save or the wielder is Charmed for 24 hours (its
 * Personality). The parse put the extra acid on the save and the charm's hour on every activity.
 */
export default class GraztcharTheDecadentEnd extends DDBEnricherData {

  static SUBMISSION = "Corrosive Submission";

  static PERSONALITY = "Personality";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Graz'tchar: Charmed",
        activityMatch: GraztcharTheDecadentEnd.SUBMISSION,
        statuses: ["Charmed"],
        options: { transfer: false, durationSeconds: 3600, description: "Charmed by the wielder of Graz'tchar. Attacking you again ends the charm and deals 10d6 acid damage." },
      },
      {
        name: "Graz'tchar: Dominated",
        activityMatch: GraztcharTheDecadentEnd.PERSONALITY,
        statuses: ["Charmed"],
        options: { transfer: false, durationSeconds: 86400, description: "Charmed by Graz'tchar: once per hour it can compel you to take an action of its choice, which you believe is your own." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        const inst = { value: "", units: "inst", special: "", override: true };
        for (const activity of Object.values(activities)) {
          foundry.utils.setProperty(activity, "duration", inst);
          if (activity.name?.startsWith("Restriction: When you hit a creature that has an Intelligence score of 4")) {
            activity.name = "Corrosive Strike";
            activity.activation = { type: "action", value: 1, condition: "Against a creature with an Intelligence of 4 or higher; the acid appears to be radiant damage", override: true } as I5eActivity["activation"];
          } else if (activity.name?.startsWith("Restriction: If the creature is charmed by you via this sword")) {
            activity.name = "Corrosive Strike (Charmed)";
            activity.activation = { type: "action", value: 1, condition: "Against a creature charmed by Corrosive Submission: the charm ends; the acid appears to be radiant damage", override: true } as I5eActivity["activation"];
          } else if (activity.type === "save" && activity.name === GraztcharTheDecadentEnd.SUBMISSION) {
            activity.activation = { type: "special", value: null, condition: "You hit a creature with an Intelligence of 4 or higher; a success, or the charm ending, makes it immune for 24 hours", override: true } as I5eActivity["activation"];
            activity.range = { value: "5", units: "ft", special: "", override: true } as I5eActivity["range"];
            foundry.utils.setProperty(activity, "damage.parts", []);
            foundry.utils.setProperty(activity, "duration", { value: "1", units: "hour", special: "", override: true });
          } else if (activity.type === "save" && activity.name === GraztcharTheDecadentEnd.PERSONALITY) {
            activity.activation = { type: "special", value: null, condition: "The attuned wielder disobeys the sword's urges for an extended time", override: true } as I5eActivity["activation"];
            activity.range = { value: null, units: "self", special: "", override: true } as I5eActivity["range"];
            foundry.utils.setProperty(activity, "target", { override: true, prompt: false, affects: { count: "", type: "self", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } });
            foundry.utils.setProperty(activity, "duration", { value: "24", units: "hour", special: "", override: true });
          }
          // the extra dice and the saves are the attuned sword's magic; its plain attack is not
          if (activity.type !== "attack" || activity.name?.startsWith("Corrosive Strike")) {
            foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          }
        }
      },
    };
  }

}
