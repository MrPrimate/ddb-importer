import DDBEnricherData from "../data/DDBEnricherData";
import { weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Red Wizard Blade (Legendary Magic Items): a dagger whose melee hits deal an extra 3d12 necrotic;
 * a creature it reduces to 0 hit points dies and cannot be raised except by a deity or a tablet of
 * reawakening. dnd5e offers the dagger's attack modes (one-handed, thrown) on every attack activity,
 * so DDB's restricted attack goes and the necrotic dice are a damage rule on an enchantment of the
 * dagger itself (so two daggers do not stack), for attacks dnd5e rolls as melee: a thrown mode rolls
 * as ranged. Damage rolled with no attack roll before it has no mode and counts as melee.
 */
export default class RedWizardBlade extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [weaponDamageEnchantment("Red Wizard Blade", [
      weaponDamageBonus(this, "3d12[necrotic]", [DDBEnricherData.ChangeHelper.MELEE_ATTACK_FILTER]),
    ], { description: "Melee hits with the dagger deal an extra 3d12 necrotic damage." })];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const [id, activity] of Object.entries(activities)) {
          if (activity.type !== "attack") continue;
          if (activity.name?.startsWith("Restriction:")) {
            delete activities[id];
            continue;
          }
          activity.activation = {
            type: "action",
            value: 1,
            condition: "A creature this reduces to 0 hit points dies and can't be raised except by a deity or a tablet of reawakening",
            override: true,
          } as I5eActivity["activation"];
        }
      },
    };
  }

}
