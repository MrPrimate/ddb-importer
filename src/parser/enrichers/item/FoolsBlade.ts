import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";

/**
 * Fool's Blade (The Book of Many Things), the root and its swords (exact-name hints: a "Fool's "
 * include would catch the Fool's Lamp): +2 (DDB's). Fool's Feint, a bonus action for the blade's use
 * per dawn: Advantage on attacks against one creature within 5 feet until the start of your next turn
 * (an effect on that creature to track; dnd5e has no per-target Advantage). Misdirect, a reaction once
 * per dawn on its own use: a DC 15 Intelligence save or the attack targets another creature of your
 * choice in the attacker's reach (the parse spent the blade's use on it).
 */
export default class FoolsBlade extends DDBEnricherData {

  static FEINT = "Fool's Feint";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  /** The parse gave the sword's attack the feint's "until the start of your next turn". */
  override get activity(): IDDBActivityData {
    return { data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  /** DDB's ammunition-typed root parses Misdirect as its only activity; it is rebuilt below. */
  override get stopDefaultActivity(): boolean {
    return this.data.type !== "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the ammunition-typed root has no item uses for the feint to spend
    return [
      ...(this.data.type === "weapon" ? [itemFeature(FoolsBlade.FEINT, {
        activationType: "bonus",
        condition: "While wielding it: one creature within 5 feet; Advantage on your attack rolls against it until the start of your next turn",
        charges: "1",
        targetCreature: true,
        range: { value: "5", units: "ft" },
        effects: true,
      })] : []),
      itemProperty("Misdirect", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "reaction",
        condition: "When a creature within 60 feet targets you with an attack roll: on a failure the attack targets another creature of your choice within the attacker's reach",
        save: { ability: ["int"], formula: "15" },
        range: { value: "60", units: "ft" },
        uses: { max: "1", period: "dawn" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.data.type !== "weapon") return [];
    return [{
      name: "Fool's Feint: Feinted",
      activityMatch: FoolsBlade.FEINT,
      // the feinting wielder's attacks only (as Iron Hero's Vengeful Strike)
      ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("effectOriginTokenId === tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      options: {
        transfer: false,
        expiry: "sourceStart",
        description: "The blade's wielder has Advantage on attack rolls against you until the start of their next turn.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
