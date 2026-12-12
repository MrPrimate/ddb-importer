import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * "The lich fills up to ten 10-foot cubes with fire ... each cube must have at least one face
 * adjacent to the face of another cube": the spell's contiguous cubes, so the area places as many
 * cubes as the text allows rather than one.
 */
export default class FireStorm extends _MonsterFeatureSupport {

  get cubes(): { count: number; size: string } | null {
    const words = NUMBER_MATRIX.filter((entry) => !entry.natural.includes(" ") && entry.natural !== "a");
    const match = new RegExp(`\\bfills up to (${words.map((entry) => entry.natural).join("|")}) (\\d+)-foot cubes\\b`, "i").exec(this.text);
    const count = match ? words.find((entry) => entry.natural === match[1].toLowerCase())?.num : undefined;
    if (!match || !count || !(/\badjacent to the face of another cube\b/i).test(this.text)) return null;
    return { count, size: match[2] };
  }

  override get activity(): IDDBActivityData | null {
    const cubes = this.cubes;
    if (!cubes) return null;
    return {
      overrideTemplate: true,
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({
            count: `${cubes.count}`,
            contiguous: true,
            type: "cube",
            size: cubes.size,
            units: "ft",
          }),
        }),
      },
    };
  }

}
