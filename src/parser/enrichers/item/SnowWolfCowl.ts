import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { actionActivation, activityDuration, activityTransform, limitedUses, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Snow Wolf Cowl (Heliana's Guide to Monster Hunting: Part 1): once a dawn, polymorph on yourself
 * without Concentration into one form only, a Dire Wolf (Uncommon) or a Winter Wolf (Rare and Very
 * Rare): a transform with that wolf as its form, in place of DDB's Polymorph cast (which needed
 * Concentration). The cowl's attack modifier and save DC for the form (+7 and DC 15, Very Rare +9 and
 * DC 16, with 100 hit points) and its languages are described; it ends early as a Bonus Action. Very
 * Rare's cold Resistance is DDB's. DDB's unsuffixed record reads as the Winter Wolf.
 */
export default class SnowWolfCowl extends DDBEnricherData {

  // the 2014 stat blocks, as the book is a 2014 one
  static DIRE_WOLF = "Dire Wolf#16841";

  static WINTER_WOLF = "Winter Wolf#17061";

  get recordName(): string {
    return this.ddbName;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const form = rarityValue(this.recordName, { uncommon: SnowWolfCowl.DIRE_WOLF, rare: SnowWolfCowl.WINTER_WOLF, "very rare": SnowWolfCowl.WINTER_WOLF });
    const stats = rarityValue(this.recordName, { uncommon: "+7 to hit and save DC 15", rare: "+7 to hit and save DC 15", "very rare": "+9 to hit, save DC 16 and 100 hit points" });
    // the unsuffixed record names the winter wolf with the stats left to rarity
    const formName = this.recordName.includes("(") ? form : SnowWolfCowl.WINTER_WOLF;
    return [
      itemActivity("Wolf Form", DDBEnricherData.ACTIVITY_TYPES.TRANSFORM, {
        addActivityConsume: true,
        noConsumeTargets: false,
        data: {
          uses: limitedUses({ max: "1", period: "dawn" }),
          duration: activityDuration({ units: "hour", value: "1" }),
          transform: activityTransform({ customize: true, mode: "", preset: "polymorph" }),
          settings: transformSettings({
            effects: ["origin", "otherOrigin", "spell"],
            keep: ["bio"],
            preset: "polymorph",
            transformTokens: true,
          }),
          profiles: [transformProfile({
            cr: "",
            minLevel: null,
            maxLevel: null,
            movement: [],
            name: formName,
            sizes: [],
            types: [],
            uuid: "",
          })],
        } as Partial<I5eActivity>,
      }, {
        activationOverride: actionActivation(`Polymorph on yourself without Concentration. In wolf form you speak Common, Giant and Winter Wolf, with ${stats}; end it early as a Bonus Action`),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data as { system?: { activities?: Record<string, I5eActivity> } }, ["Polymorph"]);
    removeItemSpellListEntries(this, ["Polymorph"]);
  }

}
