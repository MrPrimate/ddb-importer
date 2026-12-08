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

  /** One summon per creature, used when its own sentence's condition is met. */
  get riseActivities(): IDDBAdditionalActivity[] {
    return this.rises.map((rise) => {
      // "Vampire Spawn (MCDM)" keeps its book in the profile, which the compendium name carries
      const label = rise.name.replace(/\s*\([^)]*\)$/, "");
      return monsterSummon(rise.verb === "become" ? `Become ${label}` : `${label} Rises`, {
        creatures: [{ name: rise.name, count: "1", ...(rise.ddbId ? { ddbId: rise.ddbId } : {}) }],
        activationType: "special",
        activationCondition: rise.sentence,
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
    const creatures = this.riseCreatures;
    if (creatures.length > 0) await linkMonsterSummons(this.data, creatures, this.is2024);
  }

}
