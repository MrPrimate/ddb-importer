import SRDSummonItem from "./SRDSummonItem";
import { itemFeature } from "./_ItemActivities";
import { summonBonuses } from "../data/ActivityShapes";

/**
 * Fell-Rider Chariot (The Griffon's Saddlebag: Book Two): fire resistance while you're in it (DDB's effect,
 * disabled to enable while riding).
 * An action summons two armored nightmares hitched to it, the SRD summon table's entry, which this
 * extends: the nightmares have +1 AC. An action dismisses them from the chariot; while both exist,
 * an action shifts the nightmares, the chariot and everything in it to or from the Ethereal Plane.
 * The chariot's movement, the good-alignment balk and the reuse wait after a nightmare falls are text.
 */
export default class FellRiderChariot extends SRDSummonItem {

  override get summons(): IDDBSummonsData {
    const summons = super.summons;
    return { ...summons, bonuses: summonBonuses({ ...summons.bonuses, ac: "1" }) };
  }

  // DDB applies the fire resistance whenever the chariot is equipped; the text gives it only while you're in it
  override get override(): IDDBOverrideData {
    return {
      ...super.override,
      func: ({ enricher }) => {
        for (const effect of (enricher.data.effects ?? []) as I5eEffectData[]) {
          const changes = (foundry.utils.getProperty(effect, "system.changes") ?? []) as IActiveEffectChangeData[];
          if (effect.name !== enricher.data.name || !changes.some((change) => change.key === "system.traits.dr.value")) continue;
          effect.disabled = true;
          foundry.utils.setProperty(effect, "description", "Resistance to fire damage while you're in the chariot. Enable this effect while you ride in it.");
        }
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(super.additionalActivities ?? []),
      itemFeature("Cross the Ethereal Boundary", {
        activationType: "action",
        condition: "While both nightmares exist and you hold the reins: the nightmares, the chariot and any creatures or objects inside it magically enter the Ethereal Plane from the Material Plane, or vice versa",
      }),
    ];
  }

}
