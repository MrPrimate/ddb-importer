import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import utils from "../../../../lib/Utils";
import type DDBMonsterFeature from "../../../monster/features/DDBMonsterFeature";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * The 2014 manticore's spikes are counted in a separate trait, "Tail Spike Regrowth. The manticore
 * has twenty-four tail spikes. Used spikes regrow when the manticore finishes a long rest.", which
 * the parser leaves as text. The Tail Spike attack takes that count as its uses, each attack
 * spending one and a long rest restoring them. The 2014 spined devil's Tail Spine reads its count the
 * same way from "Limited Spines. The devil has twelve tail spines. Used spines regrow by the time the
 * devil finishes a long rest." An attack with no such trait (the 2024 manticore and spined devil, the
 * space eel's Tail Spine) keeps the parser's build.
 */
export default class TailSpike extends _MonsterFeatureSupport {

  /** "twenty-four" or "24". */
  static count(word: string): number | null {
    if ((/^\d+$/).test(word)) return Number(word);
    const value = (part: string) => NUMBER_MATRIX.find((entry) => entry.natural === part.toLowerCase())?.num;
    const parts = word.split("-").map(value);
    if (parts.some((part) => part === undefined)) return null;
    return parts.reduce((total: number, part) => total + (part ?? 0), 0);
  }

  /** The spikes the monster's traits give it, when they regrow on a long rest. */
  get spikes(): number | null {
    const source = (this.ddbParser as DDBMonsterFeature | null)?.ddbMonster?.source;
    const traits = utils.stripHtml(source?.specialTraitsDescription ?? "");
    const sentence = (/\bhas ([\w-]+) tail spi(?:kes|nes)\.\s*Used spi(?:kes|nes) regrow (?:when|by the time) [^.]*\bfinishes a long rest\b/i).exec(traits);
    if (!sentence) return null;
    return TailSpike.count(sentence[1]);
  }

  override get activity(): IDDBActivityData | null {
    return this.spikes ? { addItemConsume: true, primaryOnly: true } : null;
  }

  override get override(): IDDBOverrideData | null {
    const spikes = this.spikes;
    if (!spikes) return null;
    return {
      uses: limitedUses({ max: `${spikes}`, period: "lr" }),
    };
  }

}
