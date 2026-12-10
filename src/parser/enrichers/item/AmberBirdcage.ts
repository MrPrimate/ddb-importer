import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Amber Birdcage (The Crooked Moon Part One). DDB parses one save with a Bonus Action and a 60-foot
 * radius, mixing Sense Fiends and Capture Fiend, so the properties are built here.
 *
 * - Sense Fiends: a Bonus Action sense.
 * - Capture Fiend: a DC 15 Charisma save for one Bloodied Fiend within 60 feet.
 * - Release Songbird and Consume Songbird: a Bonus Action release, and a Magic action that kills the
 *   Fiend for a spell slot (by hand) or Temporary Hit Points equal to its CR, entered as the
 *   situational bonus.
 * - Amber Curse is DDB's -1 to Wisdom saving throws; its rise with each capture or consumption is
 *   made by hand.
 */
export default class AmberBirdcage extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemFeature("Sense Fiends", {
        activationType: "bonus",
        condition: "Sense the location of Fiends, and of magical effects created by Fiends, within 60 feet of you",
      }),
      itemProperty("Capture Fiend", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        save: { ability: ["cha"], formula: "15" },
        condition: "One Bloodied Fiend you can see: on a failure it becomes an inert amber songbird trapped in the cage. Amber Curse's penalty increases by 1",
        range: { value: "60", units: "ft" },
        noeffect: true,
        data: instant,
      }),
      itemFeature("Release Songbird", {
        activationType: "bonus",
        condition: "Remove one songbird from the cage. If you stop holding it, the Fiend reverts to its true form with all its Hit Points, Hostile to you",
      }),
      itemHeal("Consume Songbird", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"] }), {
        activationType: "action",
        condition: "Consume a songbird you hold: the Fiend dies. Regain one expended spell slot of a level up to half its CR instead, or enter its CR as the situational bonus. Amber Curse's penalty increases by 1",
        selfTarget: true,
        data: instant,
      }),
    ];
  }

}
