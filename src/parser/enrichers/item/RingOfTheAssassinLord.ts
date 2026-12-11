import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Ring of the Assassin Lord (The Griffon's Saddlebag: Book Two), for a rogue: you can deal Sneak Attack
 * damage twice on each of your turns, against different targets, the second halved (Second Sneak
 * Attack). It gains a mark whenever your Sneak Attack reduces a creature of challenge rating 1 or
 * higher to 0 hit points; at 50 marks your Dexterity and its maximum increase by 2 (Fifty Marks, applied
 * to you). DDB's utility is replaced.
 */
export default class RingOfTheAssassinLord extends DDBEnricherData {

  static MARKS = "Fifty Marks";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Second Sneak Attack", {
        activationType: "special",
        condition: "Once on each of your turns, after dealing Sneak Attack damage: deal it again on an attack against a different target, halved. A creature of challenge rating 1 or higher you reduce to 0 hit points with Sneak Attack damage adds a mark to the ring (up to 50)",
      }),
      itemFeature(RingOfTheAssassinLord.MARKS, {
        condition: "The ring gains its 50th mark: your Dexterity and its maximum increase by 2. It stays with you, ring or no ring, until another creature attunes to the ring and gains this bonus (delete the effect then)",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of the Assassin Lord: Fifty Marks",
        activityMatch: RingOfTheAssassinLord.MARKS,
        changes: [
          // an upgrade: an actor with no stored maximum would read 2 from an add
          helper.upgradeChange("22", 3, "system.abilities.dex.max"),
          // the maximum rises with the score, so the add has no ceiling of its own; it runs before an item that sets it
          helper.addChange("2", 1, "system.abilities.dex.value"),
        ],
        // applied to the actor: an item effect would be suppressed on removing or unattuning the ring
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Once the ring has 50 marks: your Dexterity score increases by 2, as does your maximum for that score. It ends when another creature attunes to the ring and gains the bonus. It sets the maximum to 22: raise it by hand if yours was already above 20.",
        },
      },
    ];
  }

}
