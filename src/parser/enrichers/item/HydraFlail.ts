import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { activityDuration, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Hydra Flail (The Griffon's Saddlebag: Book Two): +2 to damage rolls for each head the flail has,
 * up to +6. It starts with one (the weapon's own damage bonus, replacing DDB's restricted attack), and
 * a critical hit against a hostile creature grows another for 1 hour: a self-enchant with a two-head
 * (+4) and a three-head (+6) profile. Using it again with the other profile changes the count; with
 * the active one, the grown heads fall off.
 */
export default class HydraFlail extends DDBEnricherData {

  static GROW = "Grow a Head";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(HydraFlail.GROW, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "When you score a critical hit with the flail against a hostile creature, it grows another spiked head (up to three) for 1 hour: pick the new head count. Picking three heads restarts the hour, so drop back to two by hand when the first grown head's hour is up. Pick the active count to let the grown heads fall off",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: activityDuration({ units: "hour", value: "1" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [2, 3].map((heads): IDDBEffectHint => ({
      type: "enchant",
      name: `Hydra Flail: ${heads} Heads`,
      activityMatch: HydraFlail.GROW,
      changes: [
        DDBEnricherData.ChangeHelper.overrideChange(`{} (${heads} Heads)`, 20, "name"),
        DDBEnricherData.ChangeHelper.overrideChange(`${heads * 2}`, 20, "system.damage.base.bonus"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: `The flail has ${heads} heads: +${heads * 2} to its damage rolls. The grown heads fall off after 1 hour.`,
      },
      data: { _id: utils.namedIDStub("Hydra Flail Heads", { prefix: "ench", postfix: heads }) },
    }));
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        foundry.utils.setProperty(enricher.data, "system.damage.base.bonus", "2");
      },
    };
  }

}
