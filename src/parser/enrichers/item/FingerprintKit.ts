import DDBEnricherData from "../data/DDBEnricherData";
import { hasToolUses, toolCheck, extraToolCheck } from "./_ToolChecks";

/** Fingerprint Kit (Cthulhu by Torchlight): its two Utilize checks, each with its own DC. */
export default class FingerprintKit extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    return hasToolUses(this) ? toolCheck(this, "Reveal a Fingerprint", "int", 20) : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hasToolUses(this) ? [extraToolCheck(this, "Match a Fingerprint", "int", 15)] : [];
  }

}
