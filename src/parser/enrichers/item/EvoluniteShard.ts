import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, activityTransform, rangePatch, specialActivation, targetPatch, templatePatch, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Evolunite Shard (Dr Dhrolin's Dictionary of Dinosaurs), filed by DDB as a trinket: touching a
 * creature's exposed body destroys the shard (the one use) and gives it a mutation for 1 hour from
 * the DM's Minor Mutation Table (DDB's utility, at touch). More than five shards on one creature
 * within an hour polymorph it into a tiny crab with 2 Hit Points for 1 hour: a transform to the
 * 2014 SRD Crab (the 2024 Crab has 3), used by the creature (or the GM for it). Custom settings take
 * the crab's own Hit Points, where dnd5e's Polymorph preset would keep the creature's and add the
 * crab's as temporary ones; the transform does not revert itself, so it is reverted by hand after
 * the hour. Trinkets keep a spent use rather than spending their quantity.
 */
export default class EvoluniteShard extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Touch a Creature",
      addItemConsume: true,
      activationCondition: "The shard touches a creature's exposed body and dissolves into it: the DM rolls on the Minor Mutation Table",
      overrideActivation: true,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [{
      init: { name: "Crab Polymorph", type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM },
      build: {
        generateActivation: true,
        generateTarget: true,
        generateRange: true,
        activationOverride: specialActivation("More than five Evolunite shards used on this creature within 1 hour: the creature uses this (or the GM for it), and reverts after 1 hour"),
        rangeOverride: rangePatch({ units: "self" }),
        targetOverride: targetPatch({ type: "self", count: "", choice: false, template: templatePatch({ type: "" }) }),
      },
      overrides: {
        noConsumeTargets: true,
        noeffect: true,
        noTemplate: true,
        data: {
          duration: activityDuration({ units: "hour", value: "1" }),
          transform: activityTransform({ customize: true, mode: "" }),
          settings: transformSettings({
            // the crab's statistics, Hit Points included, replace the creature's
            effects: ["origin", "otherOrigin", "spell"],
            keep: ["bio"],
            merge: [],
            other: [],
            spellLists: [],
            preset: "",
            transformTokens: true,
            minimumAC: "",
            tempFormula: "",
          }),
          // the text's 2 Hit Points are the 2014 Crab's, whichever ruleset the item is
          profiles: [transformProfile({ name: "Crab#16833" })],
        } as Partial<I5eActivity>,
      },
    }];
  }

}
