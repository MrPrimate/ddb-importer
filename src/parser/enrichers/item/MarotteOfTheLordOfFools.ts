import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";

/**
 * Marotte of the Lord of Fools (The Crooked Moon Part One), a relic rod: a Spellcasting Focus whose
 * spell attack and save DC bonus DDB's records carry. DDB's parse linked a Frightened status to
 * every cast; it belongs only to Coulrophobia.
 *
 * - Coulrophobia (all): a Reaction after succeeding on a save to avoid Frightened, forcing the
 *   creature that made the effect to make the same save (rolled from its own sheet) or be
 *   Frightened until the end of your next turn.
 * - Fortune's Fool (all): DDB's Hideous Laughter cast at DC 16 + the bonus, once per dusk, regained
 *   early on rolling a 1 on a D20 Test (by hand).
 * - Fool's Motley (Very Rare+): DDB's False Life cast at will. Slapstick is described.
 * - Lord of Fools (Legendary): DDB's Mass Suggestion cast at DC 19, once per dusk.
 */
export default class MarotteOfTheLordOfFools extends CrookedMoonRelic {

  static COULROPHOBIA = "Coulrophobia";

  get relicKey(): string {
    return "ddbMarotteOfTheLordOfFools";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(MarotteOfTheLordOfFools.COULROPHOBIA, {
        activationType: "reaction",
        condition: "You succeed on a saving throw to avoid the Frightened condition: the creature that created the effect makes the same saving throw, and is Frightened on a failure",
        targetCreature: true,
        rangeSpecial: "The creature that created the effect",
        duration: { value: "", units: "spec", special: "Until the end of your next turn" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: MarotteOfTheLordOfFools.COULROPHOBIA,
        activityMatch: MarotteOfTheLordOfFools.COULROPHOBIA,
        statuses: ["Frightened"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceEnd",
          description: "Frightened until the end of the marotte holder's next turn. Apply on a failed save.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["False Life", "Mass Suggestion"]);
    setItemCastUses(this.data, { limited: ["Tasha's Hideous Laughter", "Mass Suggestion"], period: "dusk", unlimited: ["False Life"] });
    setItemCastDetails(this.data, {
      "Tasha's Hideous Laughter": {
        dc: this.dc,
        activation: { type: "action", value: 1, condition: "Regain the use early when you roll a 1 on the d20 for a D20 Test" },
      },
      "Mass Suggestion": {
        dc: 19,
        activation: { type: "action", value: 1, condition: "Ends on a creature behind Total Cover or more than 120 feet away; a creature affected by your Hideous Laughter automatically fails the save" },
      },
      "False Life": { activation: { type: "action", value: 1, condition: "Your clothing and armor look like a fool's motley for the spell's duration" } },
    });
  }

}
