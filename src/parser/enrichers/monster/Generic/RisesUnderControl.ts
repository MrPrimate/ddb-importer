import utils from "../../../../lib/Utils";
import { linkMonsterSummons, monsterSummon } from "../_MonsterSummons";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { monsterLinksToResidue, parseRise, parseRises } from "./_SummonText";

/**
 * A hit that turns its victim into a new creature under the monster's or the DM's control: the
 * 2024 lycanthropes' "it instead becomes a Werewolf under the DM's control", a vampire's "rises
 * the following sunset as a Vampire Spawn under the vampire's control", a wight's Zombie. As the
 * official Monster Manual does ("Become Werewolf", "Vampire Spawn Rises"), a summon of that
 * creature sits beside the parsed attack or save, used when the sentence's condition is met.
 * The parser's own activities stay.
 */
export default class RisesUnderControl extends _MonsterFeatureSupport {

  /** "targets a Humanoid corpse within 10 feet of itself", "targets one dead soldier" */
  static CORPSE_TARGET = /\btargets? (?:an?|one) [^.;]*?\b(?:corpse|dead)\b[^.;]*/i;

  static matches(text: string): boolean {
    return parseRise(text) !== null;
  }

  /** The raw text with any monster links rewritten to the residue form, and the ids those links gave. */
  get linked(): { text: string; ids: Map<string, number> } {
    const raw = this.parser.html;
    if (!raw) return { text: this.text, ids: new Map() };
    const { html, ids } = monsterLinksToResidue(raw);
    return { text: utils.stripHtml(html).replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim(), ids };
  }

  /** The first creature the victim becomes, with its DDB id when the text links it. */
  get rise(): { name: string; verb: "become" | "rise"; sentence: string; ddbId?: number } | null {
    return this.rises[0] ?? null;
  }

  /** Every creature the text says a victim becomes, each with its DDB id when the text links it. */
  get rises(): { name: string; verb: "become" | "rise"; sentence: string; ddbId?: number }[] {
    const { text, ids } = this.linked;
    return parseRises(text).map((rise) => {
      const ddbId = ids.get(rise.name.toLowerCase());
      return { ...rise, ...(ddbId ? { ddbId } : {}) };
    });
  }

  get riseCreatures(): { name: string; count: string; ddbId?: number }[] {
    return this.rises.map((rise) => ({ name: rise.name, count: "1", ...(rise.ddbId ? { ddbId: rise.ddbId } : {}) }));
  }

  /**
   * A use that does nothing but raise the creature ("Create Specter: The wraith targets a Humanoid
   * corpse within 10 feet of itself ... The target's spirit rises as a Specter"): it rolls nothing,
   * so the summon is the use itself rather than a follow-up beside it. A legendary or mythic use
   * keeps the parser's utility, which carries its legendary action cost.
   */
  get raisesOnly(): boolean {
    return this.rises.length > 0
      && ["action", "bonus", "reaction"].includes(this.parser.type ?? "")
      && RisesUnderControl.CORPSE_TARGET.test(this.text)
      && !(/\battack roll\b|\bweapon attack\b|\bspell attack\b|\bsaving throw\b|\bDC \d+\b|\d+d\d+/i).test(this.text);
  }

  /** The section a raise-only use sits in. */
  get raiseActivation(): TActivationCost {
    return (this.parser.type ?? "action") as TActivationCost;
  }

  /** One summon per creature, used when its own sentence's condition is met. */
  get riseActivities(): IDDBAdditionalActivity[] {
    const raisesOnly = this.raisesOnly;
    const target = raisesOnly ? RisesUnderControl.CORPSE_TARGET.exec(this.text)?.[0] ?? "" : "";
    const targetRange = (/\bwithin (\d+) feet\b/i).exec(target)?.[1];
    return this.rises.map((rise) => {
      // the use's reach ("targets a humanoid within 10 feet"); where the creature appears ("It rises
      // as a haze husk in an unoccupied space within 5 feet") is near the corpse, so it is only a
      // fallback
      const range = raisesOnly
        ? (targetRange ?? (/\b(?:rises?|becomes?) as an? [^.]*?\bwithin (\d+) feet\b/i).exec(rise.sentence)?.[1])
        : undefined;
      // "Vampire Spawn (MCDM)" keeps its book in the profile, which the compendium name carries
      const label = rise.name.replace(/\s*\([^)]*\)$/, "");
      return monsterSummon(rise.verb === "become" ? `Become ${label}` : `${label} Rises`, {
        creatures: [{ name: rise.name, count: "1", ...(rise.ddbId ? { ddbId: rise.ddbId } : {}) }],
        activationType: raisesOnly ? this.raiseActivation : "special",
        activationCondition: raisesOnly ? "" : rise.sentence,
        ...(range ? { range } : {}),
        // a raise-only use with uses or a recharge spends them, as the utility it replaces did
        ...(raisesOnly && this.data.system?.uses?.max ? { consume: true } : {}),
      });
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.riseActivities;
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    if (this.raisesOnly) {
      // the parser's utility for the same use, which the summon replaces; a reaction's trigger
      // ("Trigger: ...") is its activation condition, which the summon takes over
      const activities = this.document.system.activities as Record<string, IActivityData>;
      const utilities = Object.entries(activities).filter(([, activity]) => activity.type === "utility");
      const condition = utilities.map(([, activity]) => activity.activation?.condition).find((text) => text);
      for (const [id] of utilities) delete activities[id];
      if (condition) {
        for (const activity of Object.values(activities)) {
          if (activity.type === "summon" && activity.activation && !activity.activation.condition) {
            activity.activation.condition = condition;
          }
        }
      }
    }
    const creatures = this.riseCreatures;
    if (creatures.length > 0) await linkMonsterSummons(this.data, creatures, this.is2024);
  }

}
