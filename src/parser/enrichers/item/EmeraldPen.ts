import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastUses } from "./_ItemActivities";

/**
 * Emerald Pen (Fizban's Treasury of Dragons): illusory script at will while holding it, with no
 * material components (verbal and somatic still apply).
 */
export default class EmeraldPen extends DDBEnricherData {

  static SPELL = "Illusory Script";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  /** The cast, DDB's item spell or the one read from the description, is free and ignores only the material component. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [EmeraldPen.SPELL] });
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast") continue;
      foundry.utils.setProperty(activity, "spell.properties", ["material"]);
    }
  }

}
