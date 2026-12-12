import DDBEnricherData from "../data/DDBEnricherData";
import { activityCheck, descriptionPatch } from "../data/ActivityShapes";

/**
 * The reaction redirects a spell of 3rd level or lower outright. Against a higher spell the caster
 * makes an ability check with their spellcasting ability against DC 10 + that spell's level: the
 * cast is that check (rolled by the caster, no DC set). From a 5th-level slot a spell of a lower
 * level than the slot needs no check.
 */
export default class Weavebend extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        check: activityCheck({
          ability: "spellcasting",
        }),
        description: descriptionPatch({ chatFlavor: "Against a spell of 4th level or higher, make this check against DC 10 + that spell's level; on a success the spell is redirected." }),
      },
    };
  }

}
