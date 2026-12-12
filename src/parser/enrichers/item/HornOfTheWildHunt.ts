import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { hasItemSource, itemProperty, removeItemCasts } from "./_ItemActivities";
import { activityTemplate, selfRange, summonBonuses } from "../data/ActivityShapes";

/**
 * Horn of the Wild Hunt. The Griffon's Saddlebag: Book Two horn (3 charges, 1d3 back at dawn, DDB's)
 * spends a charge and an action on either a war elk, as if by find steed (the SRD summon table's
 * giant elk, made Large with 37 hit points: 5 fewer than the giant elk), or a spectral stampede: a
 * 60-by-15-foot line, DC 15 Dexterity save, 4d10 force and prone on a failure, half and not prone on
 * a success. DDB's find steed cast and save are replaced. The other book's horn of this name casts
 * conjure animals and conjure fey from DDB's casts, so this enricher leaves it alone.
 */
export default class HornOfTheWildHunt extends SRDSummonItem {

  static STAMPEDE = "Spectral Stampede";

  get isSaddlebag(): boolean {
    return hasItemSource(this, 156);
  }

  override get entry(): ISRDItemSummon | null {
    return this.isSaddlebag ? super.entry : null;
  }

  override get summons(): IDDBSummonsData {
    const summons = super.summons;
    return { ...summons, bonuses: summonBonuses({ ...summons.bonuses, hp: "-5" }) };
  }

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      // find steed's celestial, fey or fiend choice
      data: { ...activity.data, creatureSizes: ["lg"], creatureTypes: ["celestial", "fey", "fiend"] } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    if (!this.isSaddlebag) return super.additionalActivities;
    return [
      ...(super.additionalActivities ?? []),
      itemProperty(HornOfTheWildHunt.STAMPEDE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Speak the command word and blow the horn: a spectral stampede of elk tramples a line 60 feet long and 15 feet wide extending from you",
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["force"] })],
        onSave: "half",
        charges: "1",
        range: selfRange(),
        template: activityTemplate({ type: "line", size: "60", width: "15" }) as I5eActivityTarget["template"],
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isSaddlebag) return super.effects;
    return [
      ...super.effects,
      {
        name: "Trampled",
        activityMatch: HornOfTheWildHunt.STAMPEDE,
        statuses: ["Prone"],
        options: { transfer: false },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    if (this.isSaddlebag) removeItemCasts(this.data, ["Find Steed"]);
  }

}
