import type DDBItem from "../../item/DDBItem";
import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemFeature, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Spymaster's Signet, a Seal of Drakkenheim (Dungeons of Drakkenheim): disguise self at will, and
 * once per dawn an action turns you Invisible, with what you wear and carry, for 1 minute or until
 * a bonus action ends it. DDB keeps the dawn use on the item, but a munch that ships disguise self
 * as an item spell clears it and the parser moves it onto Turn Invisible, so Turn Invisible always
 * holds its own dawn use (seeded from DDB's count): a re-import that changes path keeps the spend.
 * Crown Authority's rebuke comes from the Seal base.
 */
export default class SpymastersSignet extends SealOfDrakkenheim {

  static INVISIBLE = "Turn Invisible";

  static CASTS = [{ spell: "Disguise Self", atWill: true }];

  override get sealActivities(): IDDBAdditionalActivity[] {
    return [
      ...ownUseCastFallbacks(SpymastersSignet.CASTS),
      ...ownUseCasts(this, SpymastersSignet.CASTS),
      itemFeature(SpymastersSignet.INVISIBLE, {
        activationType: "action",
        condition: "A bonus action makes you visible again",
        period: "dawn",
        duration: { value: "1", units: "minute" },
        effects: true,
      }),
    ];
  }

  override get sealEffects(): IDDBEffectHint[] {
    return [
      {
        name: "Spymaster's Signet: Invisible",
        activityMatch: SpymastersSignet.INVISIBLE,
        statuses: ["Invisible"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You and anything you are wearing or carrying are invisible for 1 minute, or until you use a bonus action to become visible again.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, SpymastersSignet.CASTS);
    dropOwnUseCastFallbacks(this, SpymastersSignet.CASTS);
    const system = this.data.system as { activities?: Record<string, I5eActivity> };
    const invisible = Object.values(system.activities ?? {}).find((activity) => activity.name === SpymastersSignet.INVISIBLE);
    const ddbItem = (this.ddbParser as DDBItem | undefined)?.ddbItem;
    const used = Number(ddbItem?.limitedUse?.numberUsed ?? ddbItem?.chargesUsed ?? 0);
    if (invisible?.uses && used > 0) invisible.uses.spent = Math.min(used, 1);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

}
