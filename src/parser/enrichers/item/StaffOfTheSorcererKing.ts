import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, itemProperty, optinSaveAdvantage } from "./_ItemActivities";
import { activityTransform, instantDuration, permanentDuration, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Staff of the Sorcerer King (Grim Hollow Campaign Guide), which DDB types as ammunition: a +2 magic
 * Spear (the SRD spear for the item's ruleset, with DDB's +2) you are proficient with while
 * attuned. While holding it: +2 to spell attack rolls (DDB's), Humanoids take a -2 penalty to saves
 * against your spells (AC5e), and Advantage on saves against spells that target only you (an AC5e
 * opt-in, or a disabled effect to enable). The curse's midnight DC 17 Constitution save lowers your
 * Hit Point maximum by 10 on a failure unless you are Undead: an applied Withered effect on
 * hp.tempmax, lowered by hand on later failures, since dnd5e's maximum damage would clear on a Long
 * Rest (only a Wish restores it) and can raise a wounded bearer's Hit Points. At 0 you die
 * and rise as a Wight (Rise as a Wight, a transform into DDB's Wight for the item's ruleset). The
 * curse's Disadvantage on attacks with other weapons is a dnd5e rule on weapon attacks not made with
 * the staff, applied by Cursed when you attune and kept until the curse is broken, since the curse
 * outlasts unequipping the staff.
 */
export default class StaffOfTheSorcererKing extends DDBEnricherData {

  static CURSED = "Cursed";

  static WITHERED = "Staff of the Sorcerer King: Withered";

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      replaceDefaultActivity: true,
      systemType: { value: "simpleM", baseItem: "spear" },
      copySRD: {
        name: "Spear",
        type: "weapon",
        uuid: this.is2014 ? "Compendium.dnd5e.items.Item.OG4nBBydvmfWYXIk" : "Compendium.dnd5e.equipment24.Item.phbwepSpear00000",
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Midnight Curse", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "17" },
        condition: "While cursed, each day at midnight: on a failure your Hit Point maximum is reduced by 10 unless you are Undead (apply Withered, or lower its reduction by 10 more if you have it). Only a Wish restores it; at 0 you die and rise as a Wight",
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
      itemFeature(StaffOfTheSorcererKing.CURSED, {
        condition: "When you attune to the staff: apply the curse to yourself, and remove it when the curse is broken with Remove Curse or similar magic",
        duration: permanentDuration(),
        effects: true,
      }),
      itemActivity("Rise as a Wight", DDBEnricherData.ACTIVITY_TYPES.TRANSFORM, {
        activationType: "special",
        activationCondition: "Your Hit Point maximum is reduced to 0 while cursed: you die and immediately rise as a Wight",
        targetSelf: true,
        data: {
          duration: permanentDuration(),
          transform: activityTransform({ customize: true, mode: "" }),
          settings: transformSettings({
            effects: ["origin", "otherOrigin"],
            keep: ["bio"],
            preset: "",
            transformTokens: true,
          }),
          profiles: [transformProfile({
            cr: "",
            minLevel: null,
            maxLevel: null,
            movement: [],
            name: this.is2014 ? "Wight#17059" : "Wight#5195269",
            sizes: [],
            types: [],
            uuid: "",
          })],
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Staff of the Sorcerer King: Cull Subjects",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("bonus=-2; isSpell && rollingActor.creatureType.includes('humanoid')", 20, "flags.automated-conditions-5e.grants.save.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Humanoids have a -2 penalty to saving throws against your spells." },
      },
      {
        name: StaffOfTheSorcererKing.WITHERED,
        activityMatch: "Midnight Curse",
        changes: [helper.unsignedAddChange("-10", 20, "system.attributes.hp.tempmax")],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Your Hit Point maximum is reduced by 10 for each failed Midnight Curse save: lower this effect's change by 10 more on each later failure. Only a Wish spell restores it, so it outlasts rests; if your Hit Point maximum reaches 0, you die and rise as a Wight.",
        },
      },
      {
        name: "Staff of the Sorcerer King: Cursed",
        activityMatch: StaffOfTheSorcererKing.CURSED,
        changes: [
          helper.ruleDisadvantageChange("attack", {
            // the 2014 SRD Unarmed Strike is classified as a weapon attack, but is not a weapon
            conditions: [helper.WEAPON_ATTACK_FILTER, { o: "NOT", v: this.selfIdentifierFilter }, { o: "NOT", v: { k: "item.identifier", o: "exact", v: "unarmed-strike" } }],
          }),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "While cursed, you have Disadvantage on attack rolls made with weapons other than the staff. Remove this effect when the curse is broken with Remove Curse or similar magic." },
      },
      ...optinSaveAdvantage(
        "Staff of the Sorcerer King: Spell Shield",
        "A saving throw against a spell that targets only you",
        "Advantage on saving throws against spells that target only you.",
      ),
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.data.type !== "weapon") return;
    foundry.utils.setProperty(this.data, "system.proficient", 1);
    // DDB's ammunition record makes the attack ranged only; blank lets the spear offer melee and thrown
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "attack") foundry.utils.setProperty(activity, "attack.type.value", "");
    }
  }

}
