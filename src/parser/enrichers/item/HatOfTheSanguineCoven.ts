import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId, itemCast } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Hat of the Sanguine Coven (The Griffon's Saddlebag: Book Two): chill touch at will (built here, as
 * the item parse drops DDB's cast of a spell an enricher also casts).
 * At 0 hit points you stabilize or die after six successes or failures instead of three, succeeding
 * only on 15 or higher (dnd5e's death saves are fixed at three and 10, so that is the utility's
 * text). When you roll a death save the hat can cast chill touch (+5 to hit, no action) at a
 * creature within 30 feet; a hit adds 5 to the save: a second cast with that attack bonus.
 */
export default class HatOfTheSanguineCoven extends DDBEnricherData {

  static DEATH_CAST = "Chill Touch (Death Save)";

  override get activity(): IDDBActivityData {
    return {
      name: "Death's Doorstep",
      activationType: "special",
      activationCondition: "While you have 0 hit points: you stabilize or die after your sixth successful or failed death saving throw instead of your third, but succeed only on a roll of 15 or higher",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const deathCast = itemCast("Chill Touch", { attack: 5 });
    return [
      // the item parse drops DDB's cast of a spell once an enricher casts it, so the at-will cast is built here too
      itemCast("Chill Touch"),
      {
        ...deathCast,
        init: { name: HatOfTheSanguineCoven.DEATH_CAST, type: DDBEnricherData.ACTIVITY_TYPES.CAST, id: itemActivityId(HatOfTheSanguineCoven.DEATH_CAST) },
        overrides: {
          ...deathCast.overrides,
          data: {
            activation: {
              type: "special",
              value: null,
              condition: "When you roll a death saving throw (no action required): target a creature within 30 feet that isn't behind total cover or heavily obscured. On a hit, add 5 to the saving throw",
              override: true,
            },
            range: feetRange("30"),
          },
        },
      },
    ];
  }

  // the at-will cast is the spellbook's chill touch; this one only answers a death save
  override async cleanup(): Promise<void> {
    const activity = this.data.system?.activities?.[itemActivityId(HatOfTheSanguineCoven.DEATH_CAST)] as I5eActivity | undefined;
    if (activity) foundry.utils.setProperty(activity, "spell.spellbook", false);
  }

}
