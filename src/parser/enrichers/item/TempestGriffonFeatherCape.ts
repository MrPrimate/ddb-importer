import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";
import { activityRange } from "../data/ActivityShapes";

/**
 * Tempest Griffon Feather Cape (The Griffon's Saddlebag: Book One): DDB's Lightning Resistance, and
 * Advantage on Dexterity saves against spells and effects dealing Lightning damage (an AC5e opt-in, or
 * a disabled toggle). Once per dawn (DDB's use), a Magic action turns you into lightning to travel to a
 * space you can see within 120 feet without provoking Opportunity Attacks: creatures in the 5-foot-wide
 * Line or within 5 feet of either end make a DC 16 Dexterity save, 3d10 Lightning, half on a success
 * (Lightning Form, DDB's save given the Line in place of its 120-foot radius).
 */
export default class TempestGriffonFeatherCape extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Lightning Form",
      activationType: "action",
      activationCondition: "Speak the command word: travel to an unoccupied space you can see within 120 feet without provoking Opportunity Attacks. Creatures within 5 feet of your old or new location also save",
      overrideActivation: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "self", value: "" }),
        target: {
          override: true,
          prompt: true,
          template: { count: "1", contiguous: false, type: "line", size: "120", width: "5", height: "", units: "ft" },
          affects: { count: "", type: "creature", choice: false, special: "Other creatures in the Line or within 5 feet of either end" },
        },
        damage: { onSave: "half" },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return optinSaveAdvantage(
      "Tempest Griffon Feather Cape: Storm-Touched",
      "a Dexterity save against a spell or effect that deals Lightning damage",
      "Advantage on Dexterity saving throws against spells and other effects that deal Lightning damage.",
      ["dex"],
    );
  }

}
