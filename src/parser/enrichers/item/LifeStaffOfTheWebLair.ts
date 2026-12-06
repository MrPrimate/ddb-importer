import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";

/**
 * Life-Staff of the Web Lair (World of Warcraft): 8 charges, 1d6 + 2 at dawn, Web (DC 18) for 1
 * charge and the Climb Speed (DDB's). Vampiric Silk is DDB's DC 18 Constitution save (a Bonus Action
 * and 1 charge), now dealing its 4d10 necrotic, half on a success, to a creature in your Web; a
 * creature Restrained by the webbing saves with Disadvantage (by hand). You regain half the damage
 * dealt, entered as the situational bonus. A last charge's d20 roll of 1 destroys the staff: by hand.
 */
export default class LifeStaffOfTheWebLair extends DDBEnricherData {

  static SILK = "Vampiric Silk";

  // the parsed saves stay beside the added activities
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(`${LifeStaffOfTheWebLair.SILK}: Drain`, DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }), {
        condition: "After Vampiric Silk: regain Hit Points equal to half the damage dealt, rounded down (enter it as the situational bonus)",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = LifeStaffOfTheWebLair.SILK;
          activity.activation = {
            type: "bonus",
            value: 1,
            condition: "While holding the staff: a creature in the area of your Web spell (with Disadvantage if it has the Restrained condition from the webbing)",
            override: true,
          } as I5eActivity["activation"];
          activity.range = { value: null, units: "spec", special: "A creature in the area of your Web spell", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "target", {
            override: true,
            prompt: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          });
          activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
          foundry.utils.setProperty(activity, "damage", {
            onSave: "half",
            parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["necrotic"] })],
          });
        }
      },
    };
  }

}
