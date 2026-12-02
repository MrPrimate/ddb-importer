import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemProperty, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Euryale's Aegis (The Book of Many Things): DDB's poison resistance and petrified immunity are kept.
 * Petrifying Heraldry, a bonus action for the shield's use per dawn: one creature within 30 feet makes
 * the parsed DC 20 Constitution save or is restrained; at the start of its next turn it saves again
 * (Petrification Save): on a failure petrified for 24 hours, on a success the restraint ends. The parse
 * gave the restraint the petrification's 24 hours. Lesser restoration, locate creature and transport
 * via plants once each per dawn.
 */
export default class EuryalesAegis extends DDBEnricherData {

  static SPELLS = ["Lesser Restoration", "Locate Creature", "Transport via Plants"];

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Petrifying Heraldry",
      activationCondition: "While wielding the shield: one creature you can see; at the start of its next turn it makes the Petrification Save",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: { value: "", units: "spec", special: "Until the start of the target's next turn", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemProperty("Petrification Save", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "At the start of the restrained creature's next turn: on a failure petrified for 24 hours, on a success the restraint ends",
        save: { ability: ["con"], formula: "20" },
        range: { value: "30", units: "ft" },
        data: { duration: { value: "24", units: "hour", special: "", override: true } as I5eActivity["duration"] },
      }),
      ...EuryalesAegis.SPELLS.filter((spell) => !shipped.includes(spell)).map((spell) => itemCast(spell, { perPeriod: "dawn" })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Euryale's Aegis: Blessing",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Resistance to poison damage and immunity to the petrified condition while wielding the shield." },
        changes: [helper.unsignedAddChange("poison", 20, "system.traits.dr.value"), helper.unsignedAddChange("petrified", 20, "system.traits.ci.value")],
      },
      {
        name: "Petrifying Heraldry: Restrained",
        activityMatch: "Petrifying Heraldry",
        statuses: ["Restrained"],
        options: { transfer: false, durationSeconds: null, expiry: "targetStart", description: "Restrained as your body turns to stone; make the Petrification Save at the start of your next turn." },
      },
      {
        name: "Petrifying Heraldry: Petrified",
        activityMatch: "Petrification Save",
        statuses: ["Petrified"],
        options: { transfer: false, durationSeconds: 86400, description: "Petrified for 24 hours." },
      },
    ];
  }

  /** The casts, built or shipped, once each per dawn. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: EuryalesAegis.SPELLS });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
