import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, setItemCastDetails, setItemCastSpellSlot } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Monster Hunter's weapons (one record per weapon and bonus): on a hit with the weapon, the wielder
 * can expend a ranger spell slot to cast hunter's mark on the target as part of the same action. Cast
 * this way it needs no concentration (the item parse reads that) and lasts one minute. The cast is
 * visible only to a ranger (the ranger identifier on its visibility), as the slot must be a ranger's.
 */
export default class MonsterHuntersWeapon extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Hunter's Mark": {
        activation: { type: "special", value: null, condition: "When you hit with an attack using this weapon, as part of the same action, expending a Ranger spell slot" },
        duration: durationPatch({ units: "minute", value: "1", special: "Or until the target dies", concentration: false }),
        // dnd5e 6.0 keeps a cast spell's concentration under a duration override
        ignoreProperties: ["concentration"],
      },
    });
    setItemCastSpellSlot(this.data, { "Hunter's Mark": 1 });
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== "Hunter's Mark") continue;
      foundry.utils.setProperty(activity, "visibility.identifier", "ranger");
      foundry.utils.setProperty(activity, "visibility.level", { min: 1, max: null });
    }
  }

}
