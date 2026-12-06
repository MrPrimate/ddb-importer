import DDBEnricherData from "../data/DDBEnricherData";
import { hasToolUses, toolCheck } from "./_ToolChecks";

/** Witchboard (Cthulhu by Torchlight): its Utilize check with its DC. */
export default class Witchboard extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    return hasToolUses(this) ? toolCheck(this, "Contact an Ethereal Creature", "cha", 15) : null;
  }

}
