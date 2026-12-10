import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Snake Charmer's Flute (The Griffon's Saddlebag: Book Two), for someone proficient with wind
 * instruments: ordinary snakes are indifferent to you while attuned (swarms and giant ones half the
 * time). Playing it as an action each round, any uncontrolled snake that comes within 30 feet makes a
 * Wisdom check contested by your Charisma check (Charm Snake): win and it is friendly and obeys your
 * mental commands while it can hear you play; lose and it can't be swayed for 24 hours. DDB's 24-hour
 * duration was that wait.
 */
export default class SnakeCharmersFlute extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Play the Flute",
      activationType: "action",
      activationCondition: "Requires proficiency with wind instruments. Keep playing as an action each round; any snake that comes within 30 feet of you and isn't under another creature's control makes the contest",
      data: {
        duration: specialDuration("While you keep playing"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Charm Snake", {
        ability: "cha",
        dc: "",
        self: true,
        activationType: "special",
        condition: "A snake's Wisdom check contested by your Charisma check. Win: it is friendly to you and your companions and obeys your mental commands while you keep playing, until you or your companions harm it. Lose: it can't be swayed for 24 hours. A friendly snake that starts its turn unable to hear the flute is freed and can't be swayed for 24 hours",
      }),
    ];
  }

}
