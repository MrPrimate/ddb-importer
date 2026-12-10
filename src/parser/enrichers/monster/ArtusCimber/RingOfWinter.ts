import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The ring's properties are spells and effects worked by hand; the 10-foot cube in the text is the
 * size limit of an ice object, not an area, so no template is placed.
 */
export default class RingOfWinter extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bmust be able to fit inside a \d+-foot cube\b/i).test(this.text)) return null;
    return { noTemplate: true };
  }

}
