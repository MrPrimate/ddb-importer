import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, itemUses, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

interface IElementalCharges {
  max: string;
  recovery: I5eSystemLimitedUses["recovery"];
}

/** A cast activity's spell name without the "(Drown) (Legacy)" DDB adds to an item spell. */
function castSpellName(activity: I5eActivity): string {
  return (activity.name ?? "").replace(/\s*\(.*\)\s*$/, "");
}

/**
 * The four weapons of Elemental Evil (Princes of the Apocalypse): Drown, Ironfang, Tinderstrike and
 * Windvane. Each casts dominate monster (DC 17) on an elemental of its element once per dawn, and
 * once per dawn performs its ritual inside a node of its element to create a devastation orb (an
 * hour, and 2,000 gp of special components the ritual consumes, from the orb's description).
 * Ironfang also casts shatter (DC 17) for 1 of its 3 charges (1d3 back at dawn); the others have no
 * charges, so the use DDB's text parse puts on the item goes and each power keeps its own. The
 * bonus, extra damage, resistance, language and senses come from DDB's modifiers.
 */
export default abstract class ElementalWeapon extends DDBEnricherData {

  static DOMINATE = "Dominate Monster";

  abstract get element(): string;

  abstract get ritual(): string;

  /** the item's own charges, which the charged casts spend */
  get charges(): IElementalCharges | null {
    return null;
  }

  /** charged casts beyond dominate monster */
  get chargedCasts(): { spell: string; charges: number; dc: number }[] {
    return [];
  }

  /** "an earth node", "a water elemental" */
  get elementWithArticle(): string {
    const element = this.element.toLowerCase();
    return `${(/^[aeiou]/).test(element) ? "an" : "a"} ${element}`;
  }

  #dominate(): IDDBAdditionalActivity {
    const cast = itemCast(ElementalWeapon.DOMINATE, { dc: 17 });
    return {
      ...cast,
      overrides: {
        ...cast.overrides,
        noConsumeTargets: false,
        addActivityConsume: true,
        data: { uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] } },
      },
    } as IDDBAdditionalActivity;
  }

  #ritual(): IDDBAdditionalActivity {
    const element = this.element.toLowerCase();
    return itemActivity(this.ritual, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      activationCondition: `While inside ${this.elementWithArticle} node, consuming 2,000 gp of special components: creates a devastation orb of ${element}`,
      noConsumeTargets: false,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    }, {
      activationOverride: { type: "hour", value: 1, condition: "" },
    });
  }

  // Tinderstrike's blade "smolders for 1d4 minutes" after dealing damage, which the parser reads
  // as the attack's duration
  override get activity(): IDDBActivityData {
    return { data: { duration: { value: "", units: "inst" } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const casts = shipped.includes(ElementalWeapon.DOMINATE) ? [] : [this.#dominate()];
    for (const { spell, ...options } of this.chargedCasts) {
      if (!shipped.includes(spell)) casts.push(itemCast(spell, options));
    }
    return [...casts, this.#ritual()];
  }

  // The once-per-dawn wording marks these as per-spell items, which can clear the item uses once a
  // cast is linked; Ironfang's charges are set here so its Shatter always has them. A re-import
  // keeps the spent daily uses.
  override get override(): IDDBOverrideData {
    const uses = this.charges
      ? itemUses(this, this.charges.max, this.charges.recovery)
      : { uses: { spent: 0, max: "", recovery: [] } };
    return { retainActivityUseSpent: true, ...uses };
  }

  // A dominate monster cast DDB ships with the weapon ("Dominate Monster (Drown) (Legacy)") is cast
  // once per dawn from its own use too, and only on an elemental of the weapon's element: the cast
  // keeps the spell's one action but needs its activation overridden to carry the condition. A
  // shipped charged cast can come out of the per-spell path spending its own use; it spends the
  // item's charges.
  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: [ElementalWeapon.DOMINATE] });
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast") continue;
      const spell = castSpellName(activity);
      if (spell === ElementalWeapon.DOMINATE) {
        foundry.utils.setProperty(activity, "activation", {
          type: "action",
          value: 1,
          condition: `The target is ${this.elementWithArticle} elemental`,
          override: true,
        });
      }
      const charged = this.chargedCasts.find((cast) => cast.spell === spell);
      if (charged) {
        activity.uses = { spent: 0, max: "", recovery: [] };
        foundry.utils.setProperty(activity, "consumption.targets", [
          { type: "itemUses", target: "", value: `${charged.charges}`, scaling: { mode: "", formula: "" } },
        ]);
      }
    }
  }

}
