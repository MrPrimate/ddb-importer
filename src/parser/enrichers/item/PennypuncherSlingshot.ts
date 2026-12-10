import utils from "../../../lib/Utils";
import DDBEnricherData, { type IDDBBasicDamage } from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Pennypuncher Slingshot (The Griffon's Saddlebag: Book Two): a +1 sling (DDB's) that takes two hands.
 * Fired with a coin as ammunition, a hit deals extra damage by the coin's value: +1 for a copper, 1d4
 * silver, 1d6 electrum, 1d8 gold, 1d12 platinum (Coin Shot attacks, the weapon's damage plus the
 * coin's, each spending one coin of its kind from your currency; recover coins by hand as
 * ammunition). DDB's coin "Restriction:" attacks carried the extra damage alone.
 */
export default class PennypuncherSlingshot extends WeaponProperties {

  static COINS: { coin: string; part: IDDBBasicDamage }[] = [
    { coin: "cp", part: { bonus: "1" } },
    { coin: "sp", part: { number: 1, denomination: 4 } },
    { coin: "ep", part: { number: 1, denomination: 6 } },
    { coin: "gp", part: { number: 1, denomination: 8 } },
    { coin: "pp", part: { number: 1, denomination: 12 } },
  ];

  static shotName(coin: string): string {
    return `Coin Shot (1 ${coin})`;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return PennypuncherSlingshot.COINS.map(({ coin, part }) => itemActivity(PennypuncherSlingshot.shotName(coin), DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      activationType: "action",
      activationCondition: `A ranged attack with the slingshot using a ${coin} coin as its ammunition (leave the ammunition choice empty)`,
      noConsumeTargets: false,
      // the coin is the ammunition, spent from your purse and recovered like ammunition
      additionalConsumptionTargets: [{ type: "attribute", target: `currency.${coin}`, value: "1", scaling: { mode: "", formula: "" } }],
      data: {
        attack: { type: { value: "ranged", classification: "weapon" } },
        damage: { includeBase: true, parts: [DDBEnricherData.basicDamagePart({ ...part, types: ["bludgeoning"] })] },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
      targetType: "creature",
      targetCount: "1",
    }, {
      generateAttack: true,
      generateDamage: true,
      includeBaseDamage: true,
      generateRange: false,
    }));
  }

  override get override(): IDDBOverrideData {
    return {
      // the slingshot needs two hands to attack, which DDB's properties miss
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "two");
      },
    };
  }

  override async cleanup(): Promise<void> {
    // a coin is the ammunition: dnd5e would otherwise pick the sling's last bullets
    for (const { coin } of PennypuncherSlingshot.COINS) {
      foundry.utils.setProperty(this.data, `flags.dnd5e.last.${itemActivityId(PennypuncherSlingshot.shotName(coin))}.ammunition`, "");
    }
  }

}
