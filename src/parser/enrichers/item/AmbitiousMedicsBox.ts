import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ambitious Medic's Box (The Griffon's Saddlebag: Book Two): the sun side is a healer's kit whose
 * 10 uses return at dusk (an activity use of its own); the moon side's flask fills with beer, wine or
 * whiskey once per dusk (the item's use). Attuned, you are proficient in Medicine (DDB's modifier);
 * doubling an existing proficiency is by hand. The flask and kit work unattuned.
 */
export default class AmbitiousMedicsBox extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Fill the Flask",
      activationCondition: "Speak the command word and choose beer (4 gallons), wine (1 gallon) or whiskey (8 ounces); the moon side opens from dusk until dawn",
      overrideActivation: true,
      // a character import has no parsed pool, so the parse adds no use to spend
      addItemConsume: true,
      primaryOnly: true,
      data: {
        duration: instantDuration(),
        // the box works without attunement
        visibility: { requireMagic: false },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const kit = itemFeature("Healer's Kit", {
      activationType: "action",
      period: "dusk",
      periodUses: "10",
      targetCreature: true,
      condition: "The sun side opens from dawn until dusk: stabilize a creature that has 0 hit points without a Medicine check",
    });
    foundry.utils.setProperty(kit, "overrides.data.visibility.requireMagic", false);
    return [kit];
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]), retainActivityUseSpent: true };
  }

}
