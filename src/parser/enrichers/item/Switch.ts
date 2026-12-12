import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId, itemHeal, offMidiHitPath, srdWeaponForms, weaponDamageBonus, weaponStrike } from "./_ItemActivities";
import { attackPatch, damagePatch, itemUsesTarget, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

const WILD_SHAPE = "feat:wild-shape";

/**
 * Switch (The Griffon's Saddlebag: Book One, attunement by a Druid): a rod of vines, stubbed as an
 * improvised weapon. A Bonus Action and a use of Wild Shape turn it into any simple or martial weapon
 * dealing Bludgeoning or Piercing damage without the Loading or Reach properties (Activate the Switch, a
 * self-enchantment with one profile per such base weapon of the system's SRD pack): you are proficient,
 * it makes its own ammunition (the Ammunition property dropped) and deals an extra 1d8 damage of its
 * type on a hit. While active, a Bonus Action changes the form (pick another, free of Wild Shape) or turns
 * it temporarily back into the rod (the Rod Form profile, also free, which keeps it active); it deactivates
 * after half your Druid level in hours, at 0 Hit Points, or as a Bonus Action (pick the active profile). Using your Wisdom modifier is optional (Wisdom Strike). A second use of Wild Shape
 * as a Magic action covers you in bark (Bark Armor): Temporary Hit Points of four times your Druid level
 * and an Armor Class of at least 17 until the rod deactivates.
 */
export default class Switch extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  static ACTIVATE = "Activate the Switch";

  static ACTIVATE_ID = itemActivityId("Activate the Switch");

  static BARK = "Bark Armor";

  static DURATION: I5eActivityDuration = { value: "floor(@classes.druid.levels / 2)", units: "hour", special: "Until the rod deactivates: half your Druid level in hours, at 0 Hit Points, or as a Bonus Action", override: true };

  /** Filled by the Activate the Switch build, which runs before the effects are made. */
  forms: ITrickWeaponForm[] = [];

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "improv", baseItem: "" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      allowCritical: true,
      noeffect: true,
      data: {
        attack: attackPatch({ type: "", classification: "weapon" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  /**
   * The changes every active profile shares: the name, the renamed activation and its free reuse.
   * Changing form or returning to the rod while active is free: only the first activation spends Wild
   * Shape. The Wild Shape target is added in cleanup, after a "[]" clear would be resolved to no
   * targets, so its one target is zeroed by index.
   */
  static activeChanges(label: string): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    const activity = `system.activities.${Switch.ACTIVATE_ID}`;
    return [
      helper.overrideChange(`{} (${label})`, 20, "name"),
      helper.overrideChange("Change Form or Deactivate", 20, `${activity}.name`),
      helper.overrideChange("0", 20, `${activity}.consumption.targets.0.value`),
    ];
  }

  /** The changes that make the rod a form: its type, damage, properties and range, proficiency and the extra 1d8. */
  formChanges(form: ITrickWeaponForm): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    const changes = [
      ...Switch.activeChanges(form.label),
      helper.overrideChange(form.typeValue, 20, "system.type.value"),
      helper.overrideChange(form.baseItem, 20, "system.type.baseItem"),
      helper.overrideChange(form.number, 20, "system.damage.base.number"),
      helper.overrideChange(form.denomination, 20, "system.damage.base.denomination"),
      helper.overrideChange(form.damageType, 20, "system.damage.base.types"),
      helper.overrideChange(this.is2014 ? "" : form.mastery, 20, "system.mastery"),
      helper.overrideChange("1", 20, "system.proficient"),
      helper.overrideChange(form.range.value, 20, "system.range.value"),
      // dnd5e fills a blank attack type from the rod's own before the enchantment applies
      helper.overrideChange(form.attackType, 20, "activities[attack].attack.type.value"),
      weaponDamageBonus(this, "1d8"),
    ];
    if (typeof form.range.long === "number") changes.push(helper.overrideChange(form.range.long, 20, "system.range.long"));
    for (const property of form.properties.filter((p) => p !== "amm")) {
      changes.push(helper.unsignedAddChange(property, 20, "system.properties"));
    }
    return changes;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const wisdom = weaponStrike("Wisdom Strike", {
      parts: [],
      condition: "An attack with the activated weapon using your Wisdom modifier",
      requireMagic: true,
    });
    foundry.utils.setProperty(wisdom, "overrides.data.attack.ability", "wis");
    // melee or ranged follows the form the rod takes, as the primary attack's does
    foundry.utils.setProperty(wisdom, "overrides.data.attack.type", { value: "", classification: "weapon" });
    return [
      itemActivity(Switch.ACTIVATE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Expend a use of Wild Shape: the rod becomes the weapon you pick. While active, a Bonus Action changes its form or turns it temporarily back into the rod (Rod Form), spending nothing; the duration starts again, so end it by hand when the first one is up. Pick the active profile to deactivate it",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: Switch.DURATION,
        },
        func: async () => {
          const forms = await srdWeaponForms({ is2014: this.is2014 ?? false, typeValues: ["simpleM", "martialM", "simpleR", "martialR"] });
          this.forms = forms.filter((form) => ["bludgeoning", "piercing"].includes(form.damageType)
            && !form.properties.includes("lod") && !form.properties.includes("rch"));
        },
      }),
      wisdom,
      offMidiHitPath(itemHeal(Switch.BARK, DDBEnricherData.basicDamagePart({ bonus: "4 * @classes.druid.levels", types: ["temphp"] }), {
        activationType: "action",
        condition: "Expend a second use of Wild Shape while the rod or weapon is active: bark covers you until it deactivates (end the bark by hand then, as its duration starts in full)",
        selfTarget: true,
        noeffect: false,
        data: { duration: Switch.DURATION },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...this.forms.map((form): IDDBEffectHint => ({
        type: "enchant",
        name: `Switch: ${form.label}`,
        activityMatch: Switch.ACTIVATE,
        changes: this.formChanges(form),
        options: {
          showIcon: 2,
          durationSeconds: null,
          expiry: null,
          description: [
            `The rod is a ${form.label.toLowerCase()} you are proficient with, dealing an extra 1d8 damage of its type on a hit and making its own ammunition.`,
            form.special,
          ].filter(Boolean).join(" "),
        },
        data: { _id: utils.namedIDStub(form.baseItem, { prefix: "swtForm" }) },
      })),
      {
        type: "enchant",
        name: "Switch: Rod Form",
        activityMatch: Switch.ACTIVATE,
        changes: Switch.activeChanges("Rod Form"),
        options: {
          showIcon: 2,
          durationSeconds: null,
          expiry: null,
          description: "The activated rod is temporarily back in its rod form: pick a weapon form again without spending Wild Shape.",
        },
        data: { _id: utils.namedIDStub("rodform", { prefix: "swtForm" }) },
      },
      {
        name: "Switch: Bark Armor",
        activityMatch: Switch.BARK,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("17", 20, "system.attributes.ac.min")],
        options: {
          transfer: false,
          description: "Treelike bark covers you: your Armor Class is at least 17 until the rod deactivates.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          damage: {
            base: { number: 1, denomination: 4, types: ["bludgeoning"], bonus: "", custom: { enabled: false, formula: "" }, scaling: { number: 1 } },
          },
          range: { value: null, long: null, reach: 5, units: "ft" },
          mastery: "",
        },
      },
    };
  }

  // both Wild Shape costs fall on the druid's own feature, which the consumption linking pass resolves
  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (![Switch.ACTIVATE, Switch.BARK].includes(activity.name ?? "")) continue;
      foundry.utils.setProperty(activity, "consumption.targets", [
        itemUsesTarget("1", WILD_SHAPE),
      ]);
    }
    foundry.utils.setProperty(this.data, "flags.ddbimporter.replaceActivityUses", true);
  }

}
