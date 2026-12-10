import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Potion of Animal Friendship. 2014: drinking it lets you cast animal friendship (save DC 13) at
 * will for an hour; the potion is one action cast of the spell, spending the potion, whose charm
 * lasts the hour. The cast, DDB's or the one read from the description, replaces the parse's drink
 * activity. 2024: the potion is the spell itself, a cast the parser reads from the description.
 */
export default class PotionOfAnimalFriendship extends DDBEnricherData {

  static SPELL = "Animal Friendship";

  override async cleanup(): Promise<void> {
    if (!this.is2014) return;
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const isCast = (activity: I5eActivity) => activity.type === "cast" && itemCastSpellName(activity) === PotionOfAnimalFriendship.SPELL;
    if (!Object.values(activities).some(isCast)) return;
    for (const [id, activity] of Object.entries(activities)) {
      if (!isCast(activity)) delete activities[id];
    }
    setItemCastCharges(this.data, [{ spell: PotionOfAnimalFriendship.SPELL, charges: 1, dc: 13 }]);
    setItemCastDetails(this.data, {
      [PotionOfAnimalFriendship.SPELL]: {
        activation: { type: "action", value: 1, condition: "" },
        duration: durationPatch({ units: "hour", value: "1", special: "", concentration: false }),
      },
    });
  }

}
