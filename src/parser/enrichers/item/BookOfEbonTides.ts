import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropAutoChanges, dropCastFallbacks, itemCast, itemCheck, itemFeature, itemUses, setItemCastCharges,
  setItemCastDetails, setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Book of Ebon Tides (Book of Ebon Tides): 15 charges regaining 2d6 + 3 before dawn. Its spells cast
 * with your own spell save DC (a Cast utility per spell stands in when the spell is not in the
 * compendium), douse light and minor illusion for free; spending the last charge risks the Spells
 * property on a d20. Ebon Tides (after 100 hours of study) spends 5 charges and a minute to reshape
 * Shadow Realm terrain, an Intelligence (Arcana) check read against the book's table. Shadow Lore
 * (10 minutes of research) gives 24 hours of proficiency, or double proficiency, on Arcana, History and
 * Religion checks to recall lore about the subject; DDB's modifiers made that a permanent expertise,
 * so it moves into the applied effect as a proficiency bonus added to those checks. Retributive
 * Shadows destroys the book.
 */
export default class BookOfEbonTides extends DDBEnricherData {

  static LORE = "Shadow Lore";

  static CASTS = [
    { spell: "Cloak of Shadow", charges: 1 },
    { spell: "Darkness", charges: 2 },
    { spell: "Mirror Image", charges: 2 },
    { spell: "Phantasmal Killer", charges: 4 },
    { spell: "See Invisibility", charges: 2 },
    { spell: "Seeming", charges: 5 },
    { spell: "Shadow Gateway", charges: 5 },
    { spell: "Shadow Step", charges: 4 },
    { spell: "Slither", charges: 2 },
    { spell: "Douse Light", charges: 0 },
    { spell: "Minor Illusion", charges: 0 },
  ];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const bookChargeCheck = lastChargeCheck();
    foundry.utils.setProperty(bookChargeCheck, "overrides.activationCondition",
      "After spending the last charge; on a 1, the book loses its Spells property but keeps Ebon Tides and Shadow Lore (remove the spell activities manually)");
    return [
      itemCheck("Ebon Tides", {
        ability: "int",
        skill: "arc",
        dc: "",
        activationType: "minute",
        condition: "After 100 hours of study over 30 days: concentrate for 1 minute and read the result against the table to reshape natural terrain you can see",
        charges: "5",
        self: true,
      }),
      itemFeature(BookOfEbonTides.LORE, {
        activationType: "minute",
        activationValue: 10,
        condition: "Reference the book while researching the Shadow Realm or its creatures (can be done during a short rest)",
        duration: { value: "24", units: "hour" },
        effects: true,
      }),
      itemFeature("Retributive Shadows", {
        activationType: "action",
        condition: "Rip the book in half, destroying it: four 10-foot cubes of shadow move out 20 feet a round, as creeping darkness with 1d6 more necrotic damage per remaining charge (or at the GM's choice a necrotic incendiary cloud centered on you, 1d4 more per charge)",
      }),
      ...castFallbacks(BookOfEbonTides.CASTS),
      ...BookOfEbonTides.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      bookChargeCheck,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Book of Ebon Tides: Shadow Lore",
        activityMatch: BookOfEbonTides.LORE,
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "Proficiency (or, if already proficient, double your proficiency bonus) on Intelligence (Arcana, History, or Religion) checks to recall lore about the Shadow Realm subjects you researched. Remove the bonus from other checks of those skills.",
        },
        // adding the proficiency bonus is proficiency for the unskilled and double it for the proficient
        changes: ["arc", "his", "rel"].map((skill) => helper.addChange("@prof", 20, `system.skills.${skill}.bonuses.check`)),
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, BookOfEbonTides.CASTS.filter((cast) => cast.charges > 0));
    // a free cast DDB ships comes with the item-spell path's charge cost
    setItemCastUses(this.data, { unlimited: BookOfEbonTides.CASTS.filter((cast) => cast.charges === 0).map((cast) => cast.spell) });
    // "you can use an action to expend 1 or more of its charges to cast": not the spells' own times
    setItemCastDetails(this.data, Object.fromEntries(BookOfEbonTides.CASTS.map((cast) => [cast.spell, { activation: { type: "action", value: 1, condition: "" } }])));
    dropCastFallbacks(this, BookOfEbonTides.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      // DDB sends the item no limited use, so on a character import these are its only uses
      ...itemUses(this, "15", [{ period: "dawn", type: "formula", formula: "2d6 + 3" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.skills.arc.value", "system.skills.his.value", "system.skills.rel.value"]);
        // the expertise was DDB's only change on the book
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== enricher.data.name
          || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined) ?? []).length > 0);
      },
    };
  }

}
