import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * Oathkeeper's Resolve (The Griffon's Saddlebag: Book Two, attunement by a paladin): DDB's +2 AC on
 * top of the shield's. A bonus action makes its lens shed bright light 15 feet and dim 15 more until
 * extinguished (a bonus action) or you drop to 0 hit points (Holy Light, DDB's utility). As an action,
 * or when you doff it, you throw it to a friendly creature with a free hand or an unoccupied space
 * within 30 feet: for 1 minute it sheds bright light 30 feet and dim 30 more, and friendly creatures
 * in the bright light gain the effects of your paladin auras (Radiant Aura). It is usable again
 * after 8 hours, a period dnd5e lacks: one use, restored by hand.
 */
export default class OathkeepersResolve extends DDBEnricherData {

  static HOLY = "Holy Light";

  static RADIANT = "Radiant Aura";

  override get activity(): IDDBActivityData {
    return {
      name: OathkeepersResolve.HOLY,
      activationType: "bonus",
      activationCondition: "While holding the shield",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: { value: "", units: "spec", special: "Until you extinguish it (a bonus action) or drop to 0 hit points", override: true },
        // the light is on the bearer, who applies it without targeting their own token
        range: selfRange(),
        target: {
          override: true,
          affects: { type: "self", count: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          prompt: false,
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(OathkeepersResolve.RADIANT, {
        activationType: "action",
        condition: "As an action, or when you doff the shield: speak its command word and throw it to a friendly creature with a free hand, or an unoccupied space you can see. The shield's light moves with it: remove Holy Light from yourself. Usable again 8 hours after the aura ends: restore the use by hand",
        charges: "1",
        range: { value: "30", units: "ft" },
        targetCreature: true,
        duration: { value: "1", units: "minute" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Oathkeeper's Resolve: Holy Light",
        activityMatch: OathkeepersResolve.HOLY,
        tokenChanges: [
          helper.upgradeChange(15, 20, "token.light.bright"),
          helper.upgradeChange(30, 20, "token.light.dim"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "The shield's lens sheds bright light in a 15-foot radius and dim light for an additional 15 feet, until you extinguish it or drop to 0 hit points.",
        },
      },
      {
        name: "Oathkeeper's Resolve: Radiant Aura",
        activityMatch: OathkeepersResolve.RADIANT,
        tokenChanges: [
          helper.upgradeChange(30, 20, "token.light.bright"),
          helper.upgradeChange(60, 20, "token.light.dim"),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "The thrown shield radiates holy light: bright light in a 30-foot radius and dim light for an additional 30 feet. Friendly creatures within the bright light gain the effects of the paladin's auras. Covering the shield with an opaque object blocks the light. Apply it to the creature holding the shield; for a shield on the ground, place a light by hand.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
