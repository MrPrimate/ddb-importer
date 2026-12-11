import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses, touchRange } from "../data/ActivityShapes";

/**
 * The Closing Argument (Where Evil Lives): signing a document with the quill binds each signatory to
 * its terms; it then supplies ink for 5 minutes and can't be used to sign again for a month. dnd5e
 * has no monthly recovery, so the signing has one use of its own, restored by hand. Advantage on the
 * legal and contract checks stays in the description.
 */
export default class TheClosingArgument extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Sign a Document",
      activationType: "special",
      activationCondition: "Sign a contract or other legal document with the quill: each creature that signs it while the ink flows can't willingly break its terms while the document exists; once the ink stops, no one can sign with the quill until a month has passed (restore the use by hand)",
      overrideActivation: true,
      addActivityConsume: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        uses: limitedUses({ max: "1" }),
        range: touchRange(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
