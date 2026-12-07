import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";

const SIGNETS = [
  { key: "blindness", name: "End Blindness", condition: "You have the Blinded condition while wearing the signet of blindness: end it" },
  { key: "deafness", name: "End Deafness", condition: "You have the Deafened condition while wearing the signet of deafness: end it" },
  { key: "silence", name: "Speak Through Silence", condition: "You are in an area of magical silence while wearing the signet of silence: speak a word or phrase, such as a spell's Verbal component, that can be heard through it" },
];

/**
 * Signet Rings of Blindness, Deafness, and Silence (The Griffon's Saddlebag: Book One), the set records
 * and the three single rings: each ring has 1 charge back at dawn (item uses: 1 for a single ring, 3 for
 * the set, whose charges pool). With no action a charge ends Blinded or Deafened, or lets you speak
 * through magical silence, by the matching signet (End Blindness, End Deafness, Speak Through Silence,
 * in place of DDB's bare utility).
 */
export default class SignetRingsOfBlindnessDeafnessAndSilence extends DDBEnricherData {

  get signets(): typeof SIGNETS {
    const name = (this.ddbParser?.originalName ?? this.name).toLowerCase();
    const single = SIGNETS.find((signet) => name === `signet ring of ${signet.key}`);
    return single ? [single] : SIGNETS;
  }

  override get activity(): IDDBActivityData {
    const [first] = this.signets;
    return {
      name: first.name,
      activationType: "special",
      activationCondition: `${first.condition} (no action required)`,
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.signets.slice(1).map((signet) => itemFeature(signet.name, {
      condition: `${signet.condition} (no action required)`,
      charges: "1",
    }));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, `${this.signets.length}`, [{ period: "dawn", type: "recoverAll" }]);
  }

}
