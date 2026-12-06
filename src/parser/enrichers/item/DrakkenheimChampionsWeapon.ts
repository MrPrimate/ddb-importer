import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Champion's Weapon (Monsters of Drakkenheim), every base weapon: attack rolls with it score a
 * Critical Hit on a 19 or 20. dnd5e reads a weapon's critical range from its attack activities, so
 * each one gets the threshold.
 */
export default class DrakkenheimChampionsWeapon extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type === "attack") foundry.utils.setProperty(activity, "attack.critical.threshold", 19);
        }
      },
    };
  }

}
