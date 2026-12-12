import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, activitySummon, feetRange, summonBonuses, summonMatch, summonProfile } from "../data/ActivityShapes";

/**
 * Orc Stone (Icewind Dale: Rime of the Frostmaiden): an action summons the spirit of an orc warrior
 * (orc war chief statistics) within 30 feet for 10 minutes, obeying the user; after three uses the
 * stone turns to dust, kept here as three spent uses. The war chief is a Monster Manual stat block
 * with no actor of ours, so the summon carries one blank profile to point at the creature, as the
 * Iron Flask does.
 */
export default class OrcStone extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Orc Spirit",
      type: "summon",
      activationType: "action",
      addItemConsume: true,
      noTemplate: true,
      data: {
        summon: activitySummon(),
        profiles: [summonProfile({ count: "1", name: "" })],
        // the spirit obeys the user, so it takes their token disposition
        match: summonMatch({ disposition: true }),
        bonuses: summonBonuses(),
        range: feetRange("30"),
        duration: activityDuration({ units: "minute", value: "10" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
