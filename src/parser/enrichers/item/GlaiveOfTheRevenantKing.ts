import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage } from "./_ItemActivities";

/**
 * Glaive of the Revenant King (The Griffon's Saddlebag: Book Two): a +3 sentient glaive with the
 * finesse property (DDB's). Elves and half-elves are proficient with it (by hand). Attuned, you have
 * Advantage on Charisma checks to interact with fey (an AC5e opt-in, or a disabled effect without
 * it). Energy Nullification: a target it hits loses any resistance or immunity to cold and fire
 * damage until the end of your next turn (an effect riding the attack that removes those entries).
 */
export default class GlaiveOfTheRevenantKing extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // a Set change removes an entry when the value is prefixed with "-"; above the usual grants (20)
    const lose = (trait: string) => ["cold", "fire"].map((type) => helper.addChange(`-${type}`, 50, `system.traits.${trait}.value`));
    return [
      {
        name: "Energy Nullification",
        activityTypesMatch: ["attack"],
        changes: [...lose("dr"), ...lose("di")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "Loses any resistance or immunity to cold and fire damage until the end of the glaive wielder's next turn.",
        },
      },
      ...optinCheckAdvantage(
        "Glaive of the Revenant King: Elven Kinship",
        ["cha"],
        "A Charisma check made to interact with a fey creature",
        "Advantage on Charisma checks made to interact with fey creatures.",
      ),
    ];
  }

}
