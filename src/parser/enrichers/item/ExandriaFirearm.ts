import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemActivity, itemCheck, itemUses } from "./_ItemActivities";
import { restrictedAttacksSpendShot } from "./_RestrictedAttacks";
import { actionActivation, activitySave, damagePatch, instantDuration, specialActivation, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The Exandria firearms (Critical Role: Tal'Dorei's unofficial firearm rules): DDB gives each a
 * Reload and a Misfire score as property notes. Reload is a magazine of that many shots, the item's
 * uses, spent by the attack and refilled by Reload (an attack or an action). A d20 at or below the
 * Misfire score makes the attack miss and jams the gun until a Tinker's Tools check (DC 8 + the
 * score) repairs it: with AC5e the gun's own attacks fumble at that score (its fumble threshold,
 * scoped to this weapon); without it the range is in the attack's condition, as dnd5e has no fumble
 * range. A wielder who isn't proficient misfires on one more (AC5e's item.hasProficiency).
 * Explosive (the Hand Mortar): on a hit, everything within 5 feet of the target makes a Dexterity
 * save (DC 8 + proficiency + Dexterity modifier) against 1d8 fire. Every shot also spends a bullet
 * of the weapon's ammunition, as the bullets are the firearm's ammunition.
 */
export default class ExandriaFirearm extends DDBEnricherData {

  #score(name: string): number {
    const notes = ((this.ddbParser as DDBItem).ddbDefinition.properties ?? []).find((p) => p.name === name)?.notes;
    const value = Number((/\d+/).exec(`${notes ?? ""}`)?.[0]);
    return value > 0 ? value : 0;
  }

  get reload(): number {
    return this.#score("Reload") || 1;
  }

  get misfire(): number {
    return this.#score("Misfire");
  }

  get explosive(): boolean {
    return ((this.ddbParser as DDBItem).ddbDefinition.properties ?? []).some((p) => p.name === "Explosive");
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      // only the shot itself spends the magazine
      addItemConsume: true,
      primaryOnly: true,
      ...(this.misfire > 0
        ? { activationCondition: `Misfires on a d20 of ${this.misfire} or lower (${this.misfire + 1} if not proficient): the attack misses and the gun needs repair` }
        : {}),
      data: { duration: instantDuration() },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [
      itemActivity("Reload", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Or one attack of the Attack action; you need one free hand",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "-@item.uses.spent",
      }, {
        activationOverride: actionActivation(),
      }),
    ];
    if (this.misfire > 0) {
      const check = itemCheck("Repair Misfire", {
        ability: "dex",
        skill: "tinker",
        dc: `${8 + this.misfire}`,
        // a check on the gun in your hands, not the weapon's range
        self: true,
        condition: "After a misfire; on a failure the firearm is broken until mended out of combat for a quarter of its cost",
      });
      activities.push(check);
    }
    if (this.explosive) {
      const parts = [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["fire"] })];
      activities.push(itemActivity("Explosive", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationCondition: "On a hit: everything within 5 feet of the target; a miss does not detonate",
        noTemplate: false,
        data: {
          save: activitySave({ ability: ["dex"], dc: "8 + @prof + @abilities.dex.mod" }),
          damage: damagePatch({ onSave: "none", parts }),
          duration: instantDuration(),
          range: specialRange("The target hit"),
          target: targetPatch({
            type: "creatureOrObject",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "5", units: "ft" }),
            override: true,
          }),
        },
      }, {
        generateDamage: true,
        damageParts: parts,
        activationOverride: specialActivation(),
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.misfire <= 0) return [];
    return [{
      name: "Misfire",
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: `Attacks with this firearm misfire on a d20 of ${this.misfire} or lower.`,
      },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `set=(item.hasProficiency ? ${this.misfire} : ${this.misfire + 1}); ${DDBEnricherData.ChangeHelper.ac5eSelfItemCondition()}`,
          20,
          "flags.automated-conditions-5e.attack.fumbleThreshold",
        ),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, String(this.reload)), func: ({ enricher }) => restrictedAttacksSpendShot(enricher.data) };
  }

}
