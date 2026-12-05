import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId, itemCast, itemProperty, setItemCastCharges, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Demonomicon of Iggwilv, the 2014 (Tasha's Cauldron of Everything, "(Legacy)") and 2024 records,
 * which share a name. Containment traps a fiend held in a magic circle (DC 20 Charisma with
 * Disadvantage), once per dawn from its own use rather than the book's charges; after a Long Rest a
 * trapped fiend may try to possess you (DC 20 Charisma). The seven spells (save DC 20) cost 0 to 3
 * charges, each an action: DDB's item spells (the capture ships them only with the 2024 record) or the
 * ones read from the description. Ensnarement, as the official DMG copy: magic circle naming only
 * fiends and planar binding on a fiend cast at 9th level from your own spell slot (two more casts,
 * your own DC).
 * Fiendish Scourging: while carrying the book, damage rolls for your spells against a Fiend use the
 * maximum result. AC5e maximises them; the macro activity works it out for tables without AC5e.
 */
export default class DemonomiconOfIggwilv extends DDBEnricherData {

  static SPELLS: [string, number][] = [
    ["Tasha's Hideous Laughter", 0],
    ["Magic Circle", 1],
    ["Magic Jar", 3],
    ["Planar Ally", 3],
    ["Planar Binding", 2],
    ["Plane Shift", 3],
    ["Summon Fiend", 3],
  ];

  /**
   * An Ensnarement cast: the spell at 9th level on a slot of the spell's own level, at your DC, with its
   * components and its own casting time (the fiend's Disadvantage is in the description). Its own name
   * and id, apart from the charged cast. Unlike the official copy the slot target does not scale with
   * the level: dnd5e casts a scaling cast at its level (9), and a level-scaled slot would then have to
   * be 9th level.
   */
  static ensnarement(spell: string, slot: number, target: Partial<I5eActivityTarget>): IDDBAdditionalActivity {
    const cast = itemCast(spell, { level: 9 });
    return {
      ...cast,
      init: { name: `Ensnarement: ${spell}`, type: DDBEnricherData.ACTIVITY_TYPES.CAST, id: itemActivityId(`Ensnarement ${spell}`) },
      build: cast.build,
      overrides: {
        ...cast.overrides,
        noConsumeTargets: false,
        data: {
          consumption: {
            spellSlot: true,
            // scaling lets dnd5e cast the spell at the cast's level (9); the slot target itself does not
            // scale, so the slot spent stays the spell's own level
            scaling: { allowed: true, max: `${9 - slot}` },
            targets: [{ type: "spellSlots", value: "1", target: `${slot}`, scaling: { mode: "", formula: "" } }],
          },
          target: { override: true, prompt: true, ...target } as I5eActivityTarget,
        },
      },
    };
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Containment",
      activationType: "action",
      activationCondition: "A fiend you can see trapped within a magic circle saves with Disadvantage, or is trapped in one of the book's blank pages",
      noConsumeTargets: true,
      addActivityConsume: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        range: { value: null, units: "spec", special: "A fiend you can see", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  /**
   * The charged spells that Ensnarement also casts: its casts share their compendium spell, which keeps
   * the description's cast of them from being built, so these are built here when DDB ships none.
   */
  static ENSNARED_SPELLS = ["Magic Circle", "Planar Binding"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      // first, so its id stays the one earlier imports have
      DDBEnricherData.maximumDamageActivity({
        condition: "When you make a damage roll for a spell you cast against a Fiend",
        parameters: { title: "Fiendish Scourging", sources: [{ type: "spell" }] },
      }),
      itemProperty("Possession", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "20" },
        activationType: "longRest",
        condition: "When you finish a Long Rest on the book's plane, a fiend trapped in it may try to possess you; on a success it can't try again for 7 days",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      ...DemonomiconOfIggwilv.SPELLS
        .filter(([spell]) => DemonomiconOfIggwilv.ENSNARED_SPELLS.includes(spell) && !shipped.includes(spell))
        .map(([spell, charges]) => itemCast(spell, { charges, dc: 20 })),
      DemonomiconOfIggwilv.ensnarement("Magic Circle", 3, {
        affects: { type: "creature", count: "", choice: false, special: "Name only fiends" },
        template: { count: "", contiguous: false, type: "cylinder", size: "10", width: "", height: "20", units: "ft" },
      } as Partial<I5eActivityTarget>),
      DemonomiconOfIggwilv.ensnarement("Planar Binding", 5, {
        affects: { type: "creature", count: "1", choice: false, special: "A fiend" },
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
      } as Partial<I5eActivityTarget>),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      DDBEnricherData.maximumDamageEffect({
        name: "Fiendish Scourging",
        description: "Damage rolls for spells you cast against a Fiend use the maximum possible result.",
        condition: "isSpell && opponentActor.creatureType.includes('fiend')",
      }),
    ];
  }

  /** The casts, DDB's item spells or the ones read from the description, take the printed charges and DC. */
  override async cleanup(): Promise<void> {
    const charged = DemonomiconOfIggwilv.SPELLS.filter(([, charges]) => charges > 0);
    setItemCastCharges(this.data, charged.map(([spell, charges]) => ({ spell, charges, dc: 20 })));
    setItemCastUses(this.data, { unlimited: DemonomiconOfIggwilv.SPELLS.filter(([, charges]) => charges === 0).map(([spell]) => spell) });
    // cast as an action, though several take longer on their own
    // Ensnarement is your own casting, so it ignores no components; the cast builder gives an item
    // cast with an empty list all three
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "cast" && activity.name?.startsWith("Ensnarement: ")) {
        foundry.utils.setProperty(activity, "spell.properties", []);
      }
    }
    setItemCastDetails(this.data, Object.fromEntries(DemonomiconOfIggwilv.SPELLS
      .map(([spell]) => [spell, {
        dc: 20,
        activation: { type: "action", value: 1, condition: spell === "Plane Shift" ? "To layers of the Abyss only" : "" },
      }])));
  }

}
