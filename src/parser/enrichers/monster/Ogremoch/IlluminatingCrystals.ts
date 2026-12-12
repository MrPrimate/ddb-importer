import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * Each creature within 30 feet is outlined in orange light, shedding dim light in a 10 foot radius;
 * attacks against it have advantage and it cannot benefit from being invisible. The parser reads
 * the 10 foot light as the area. The text gives no duration, so the effect lasts until removed.
 */
export default class IlluminatingCrystals extends _MonsterFeatureSupport {

  get area(): { feet: string; light: string } | null {
    const match = (/\bwithin (\d+) feet of [^.]+? becomes outlined in orange light, shedding dim light in a (\d+)-foot radius\b/i).exec(this.text);
    return match ? { feet: match[1], light: match[2] } : null;
  }

  override get activity(): IDDBActivityData | null {
    const area = this.area;
    if (!area) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature", count: "" }, { type: "radius", size: area.feet });
    return { data: { target, range: rangePatch({ units: "self", value: null }) } };
  }

  override get effects(): IDDBEffectHint[] {
    const area = this.area;
    if (!area) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Outlined in Orange Light",
        changes: [
          C.upgradeChange(area.light, 20, "token.light.dim"),
          C.overrideChange("#f28c28", 20, "token.light.color"),
          C.overrideChange("0.65", 20, "token.light.alpha"),
        ],
        midiChanges: [
          C.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
        // on a grants flag the attacker is the rolling actor, so canSee is "the attacker can see it"
        ac5eChanges: [
          C.ac5eChange("canSee", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
        options: {
          description: "Attack rolls against this creature have advantage if the attacker can see it, and it can't benefit from being invisible.",
        },
      },
    ];
  }

}
