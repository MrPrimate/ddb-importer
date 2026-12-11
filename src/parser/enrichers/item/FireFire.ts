import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath, weaponStrike } from "./_ItemActivities";
import { activityTemplate, selfRange } from "../data/ActivityShapes";

/**
 * Fire Fire! (The Griffon's Saddlebag: Book One): a light crossbow with 3 charges, 1d3 back at dawn
 * (DDB's). While it has a charge and you hold it, its ember sheds Bright Light in 20 feet and Dim
 * Light 20 feet beyond (a token light effect, switched off by hand at 0 charges), and a nonmagical Bolt
 * fired from it deals an extra 1d6 Fire damage (Burning Bolt). A charge and a Magic action spew a
 * 30-foot Cone of fire: DC 15 Dexterity save, 4d6 Fire damage, half on a success (Wave of Fire).
 * Spending the last charge rolls 1d20; on a 1 the crossbow becomes nonmagical (by hand).
 */
export default class FireFire extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Burning Bolt", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "fire" })],
        condition: "A nonmagical Bolt fired while the crossbow has at least 1 charge catches fire",
        requireMagic: true,
      }),
      offMidiHitPath(itemProperty("Wave of Fire", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "The ember spews flames; flammable objects in the area that aren't worn or carried start burning. If you spend the last charge, roll 1d20: on a 1 the ember dies and the crossbow becomes nonmagical",
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "fire" })],
        onSave: "half",
        charges: "1",
        template: activityTemplate({ count: "1", type: "cone", size: "30" }) as I5eActivityTarget["template"],
        range: selfRange(),
        noeffect: true,
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Fire Fire!: Ember Light",
      options: {
        transfer: true,
        description: "While the crossbow has at least 1 charge and you hold it, its ember sheds Bright Light in a 20-foot radius and Dim Light for an additional 20 feet.",
      },
      tokenChanges: [
        helper.upgradeChange(20, 20, "token.light.bright"),
        helper.upgradeChange(40, 20, "token.light.dim"),
      ],
    }];
  }

}
