import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { hasItemSource, itemActivity, itemText, itemUses } from "./_ItemActivities";
import { restrictedAttacksSpendShot } from "./_RestrictedAttacks";
import { activitySave, damagePatch, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Magazine counts belong only to the firearm definitions with the Reload property: the DMG firearms
 * (3, 146), Mage Hand Press's The Gunslinger Class (TGC, 197) and Heliana's Guide to Monster Hunting's
 * magitech firearms and tommybows (Part 1, 162; Part 2, 224), whose Reload property is the same rule
 * (a limited number of shots, then reload as an action or a Bonus Action).
 */
export default abstract class _ReloadFirearm extends DDBEnricherData {

  abstract capacity: number;

  /**
   * Shots before a reload: the number on the record's Reload property ("4", "(15 shots)") where
   * DDB gives one, as a third-party firearm can differ from its DMG namesake (TGC's Hunting Rifle
   * holds 4, the DMG's 5), else the DMG capacity.
   */
  get magazine(): number {
    const notes = ((this.ddbParser as DDBItem).ddbDefinition.properties ?? []).find((p) => p.name === "Reload")?.notes;
    const shots = Number((/\d+/).exec(`${notes ?? ""}`)?.[0]);
    return shots > 0 ? shots : this.capacity;
  }

  /**
   * A magic copy with charges or a once-per-dawn property of its own (Enspelled, of Throne's
   * Command) keeps those item uses, as the magazine would take them over. A family that moves its
   * property onto an activity's own use (Oceanic) returns false.
   */
  get keepsOwnItemUses(): boolean {
    return (/\b\d+ charges\b|until the next dawn|can[’']t be used again/i).test(itemText(this));
  }

  get supported(): boolean {
    // a magic copy loaded through its base firearm (DDBItemEnricher.FIREARM_FALLBACK_ENRICHERS)
    // is that DMG firearm whichever book prints the copy
    const fallback = (this.ddbEnricher as { firearmFallback?: boolean } | undefined)?.firearmFallback === true;
    if (fallback && this.keepsOwnItemUses) return false;
    return (
      (fallback || hasItemSource(this, 3, 146, 162, 197, 224)) &&
      (/reload/i).test(itemText(this)) &&
      ((this.ddbParser as DDBItem).ddbDefinition.properties ?? []).some((p) => p.name === "Reload")
    );
  }

  /**
   * The Reload property allows an action or a Bonus Action; a record whose own text restates it as
   * an action alone ("you must reload it using an action", HGtMH2's tommybows) gets no Bonus Action
   * reload.
   */
  get bonusActionReload(): boolean {
    return !(/reload (?:it|the weapon) (?:using|as) an action(?! or a bonus action)/i).test(itemText(this));
  }

  override get activity(): IDDBActivityData | null {
    // only the shot itself: a magic copy's bonus-only "Restriction:" attack fires nothing more
    return this.supported ? { addItemConsume: true, primaryOnly: true } : null;
  }

  override get override(): IDDBOverrideData | null {
    if (!this.supported) return null;
    return {
      ...itemUses(this, String(this.magazine)),
      itemUsesPool: true,
      func: ({ enricher }) => restrictedAttacksSpendShot(enricher.data),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.supported) {
      return [];
    }
    const result = [
      itemActivity("Reload (Action)", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        addItemConsume: true,
        itemConsumeValue: "-@item.uses.spent",
        // otherwise a duration parsed from the gun's text (Pump Shotgun's round) lands on the reload
        data: { duration: instantDuration() },
      }),
    ];
    if (this.bonusActionReload) {
      result.push(itemActivity("Reload (Bonus Action)", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "bonus",
        addItemConsume: true,
        itemConsumeValue: "-@item.uses.spent",
        // otherwise a duration parsed from the gun's text (Pump Shotgun's round) lands on the reload
        data: { duration: instantDuration() },
      }));
    }
    const source = (this.ddbParser as DDBItem).ddbDefinition;
    if (source.properties?.some((p) => p.name === "Burst Fire") && source.damage) {
      result.push(
        itemActivity("Burst Fire", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          activationType: "action",
          addItemConsume: true,
          itemConsumeValue: "10",
          noTemplate: false,
          activationCondition: "Expend 10 bullets; deduct inventory ammunition manually for this area attack",
          rangeType: "ft",
          rangeValue: source.range,
          overrideRange: true,
          overrideTarget: true,
          data: {
            save: activitySave({ ability: ["dex"], dc: "15" }),
            damage: damagePatch({
              onSave: "none",
              includeBase: false,
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: source.damage.diceCount,
                  denomination: source.damage.diceValue,
                  type: (source.damageType ?? "Piercing").toLowerCase(),
                }),
              ],
            }),
            target: targetPatch({ type: "creature", count: "", template: templatePatch({ type: "cube", size: "10", units: "ft" }) }),
          },
        }),
      );
    }
    return result;
  }

}
