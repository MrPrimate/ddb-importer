import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { findSRDItemSummon } from "../../companions/types/SRDItemSummonTable";
import {
  dropAutoChanges,
  itemActivity,
  itemFeature,
  itemProperty,
  itemUses,
  optinSkillAdvantage,
  setItemCastDetails,
  setItemCastUses,
} from "./_ItemActivities";

type TMask = "Crocodile" | "Hawk" | "Jackal" | "Lion" | "Mule";

/**
 * Masks of the Sacred Beasts (The Griffon's Saddlebag: Book Two): one record per mask, and DDB's
 * root describing all five (built with every mask's properties). Changing masks takes 1 minute.
 * - Crocodile: DDB's 30-foot swim speed; hold your breath for 10 minutes.
 * - Lion: Perception that relies on smell (an opt-in), and unarmed strikes with your hands become
 *   magic 1d6 slashing (an enchant on your Unarmed Strike).
 * - Hawk: Perception that relies on sight (an opt-in), no Disadvantage at long range, and feather fall
 *   on yourself at will (DDB's cast).
 * - Mule: DDB's +2 Strength (max 20), powerful build, Advantage on Strength and Dexterity checks and
 *   saves against being knocked prone (opt-ins in place of DDB's unconditional check Advantage), and
 *   a bonus action after a melee weapon hit forces a DC 16 Strength or Dexterity save or prone.
 * - Jackal: DDB's Perception Advantage and necrotic immunity; once per dusk an action fires a DC 17
 *   Constitution beam (7d8 + 30 necrotic, half on a success), and a humanoid it kills rises as a
 *   mummy under your control (the SRD summon table's Mummy).
 */
export default class MasksOfTheSacredBeasts extends SRDSummonItem {

  static MASKS: TMask[] = ["Crocodile", "Hawk", "Jackal", "Lion", "Mule"];

  static CLAWS = "Lion Claws";

  static PRONE = "Knock Prone";

  static BEAM = "Deathly Beam";

  static JACKAL = "Masks of the Sacred Beasts (Jackal)";

  /** The record's masks: its own, or every mask for DDB's root. */
  get masks(): TMask[] {
    const name = this.ddbName;
    const mask = MasksOfTheSacredBeasts.MASKS.find((candidate) => name.includes(`(${candidate})`));
    return mask ? [mask] : MasksOfTheSacredBeasts.MASKS;
  }

  /** DDB's root carries every mask, so it takes the jackal mask's mummy too. */
  override get entry(): ISRDItemSummon | null {
    return this.masks.includes("Jackal") ? findSRDItemSummon(MasksOfTheSacredBeasts.JACKAL) : null;
  }

  /** The summon table is keyed on the jackal mask's name, which the root's own name does not match. */
  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    const generate = super.summonsFunction;
    if (!generate || this.masks.length === 1) return generate;
    return (data) => generate({
      ...data,
      // reads go to the real parser; the summons function reads only the names and is2014
      ddbParser: new Proxy(data.ddbParser, {
        get: (target, property) => (property === "originalName" || property === "ddbName"
          ? MasksOfTheSacredBeasts.JACKAL
          : Reflect.get(target, property)),
      }),
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const masks = this.masks;
    const activities: IDDBAdditionalActivity[] = [
      itemFeature("Change Masks", {
        activationType: "minute",
        condition: "While attuned to a mask: end that attunement and attune to a different mask of the sacred beasts",
      }),
    ];
    if (masks.includes("Lion")) {
      activities.push(itemActivity(MasksOfTheSacredBeasts.CLAWS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "Enchant your Unarmed Strike while wearing the lion mask: your nails extend into claws. Remove the enchantment when you take the mask off",
        data: {
          restrictions: { type: "weapon", categories: ["natural"], allowMagical: true },
          duration: { value: "", units: "perm", special: "", override: true },
        } as Partial<I5eActivity>,
      }));
    }
    if (masks.includes("Mule")) {
      activities.push(itemProperty(MasksOfTheSacredBeasts.PRONE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str", "dex"], formula: "16" },
        activationType: "bonus",
        condition: "You hit a Large or smaller creature with a melee weapon attack (the creature picks the ability)",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }));
    }
    if (masks.includes("Jackal")) {
      activities.push(itemProperty(MasksOfTheSacredBeasts.BEAM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "17" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 7, denomination: 8, bonus: "30", types: ["necrotic"] })],
        onSave: "half",
        activationType: "action",
        condition: "Fire a beam of deathly green magic from your forehead at a creature you can see. A humanoid it kills rises as a mummy under your control (Raise Mummy)",
        range: { value: "60", units: "ft" },
        charges: "1",
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }));
      for (const summon of super.additionalActivities ?? []) {
        foundry.utils.setProperty(summon, "build.activationOverride", {
          type: "special",
          value: null,
          condition: "A humanoid killed by the Deathly Beam rises at the start of your next turn as a mummy under your control, acting on its own initiative; command it mentally within 120 feet (no action required). Only one mummy at a time",
        });
        // the beam spends the dusk use; the mummy rises from it for free
        foundry.utils.setProperty(summon, "overrides.noConsumeTargets", true);
        // otherwise it takes the beam's parsed range, target and duration
        foundry.utils.mergeObject(summon.overrides?.data as object, {
          range: { override: true, value: null, units: "spec", special: "The space of the humanoid the beam killed" },
          target: { override: true, affects: { count: "", type: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
          duration: { value: "", override: true },
        });
        activities.push(summon);
      }
      activities.push(itemFeature("Dismiss Mummy", {
        activationType: "bonus",
        condition: "The mummy turns to dust",
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const masks = this.masks;
    const effects: IDDBEffectHint[] = [];
    if (masks.includes("Lion")) {
      effects.push(
        ...optinSkillAdvantage("Lion Mask: Keen Smell", "prc", "Perception check that relies on smell", "While wearing the lion mask, you have Advantage on Wisdom (Perception) checks that rely on smell."),
        {
          type: "enchant",
          name: MasksOfTheSacredBeasts.CLAWS,
          activityMatch: MasksOfTheSacredBeasts.CLAWS,
          changes: [
            // above Martial Arts' custom die (priority 10); dnd5e adds @mod to a weapon's base damage
            // only when the formula lacks it
            helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
            helper.overrideChange("1d6 + @mod", 30, "system.damage.base.custom.formula"),
            // a Set change removes an entry when the value is prefixed with "-"
            helper.addChange("slashing", 20, "system.damage.base.types"),
            helper.addChange("-bludgeoning", 21, "system.damage.base.types"),
            helper.addChange("mgc", 20, "system.properties"),
          ],
          options: {
            durationSeconds: null,
            expiry: null,
            description: "Your unarmed strikes with your hands are magic weapons that deal slashing damage with a damage die of 1d6.",
          },
        },
      );
    }
    if (masks.includes("Hawk")) {
      effects.push(
        ...optinSkillAdvantage(
          "Hawk Mask: Keen Sight",
          "prc",
          "Perception check that relies on sight",
          "While wearing the hawk mask, you have Advantage on Wisdom (Perception) checks that rely on sight, and attacking at long range doesn't impose Disadvantage on your ranged attack rolls.",
        ),
        {
          name: "Hawk Mask: Long Range",
          ac5eOnly: true,
          ac5eChanges: [helper.ac5eChange("noLongDisadvantage", 20, "flags.automated-conditions-5e.range")],
          options: {
            transfer: true,
            durationSeconds: null,
            expiry: null,
            description: "Attacking at long range doesn't impose Disadvantage on your ranged attack rolls.",
          },
        },
      );
    }
    if (masks.includes("Mule")) {
      const name = "Mule Mask: Sure Footing";
      const description = "Advantage on Strength and Dexterity checks and saving throws against being knocked prone.";
      const when = "Against being knocked prone";
      effects.push(
        {
          name: "Mule Mask: Powerful Build",
          changes: [helper.overrideChange("true", 20, "flags.dnd5e.powerfulBuild")],
          options: {
            transfer: true,
            durationSeconds: null,
            expiry: null,
            description: "You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift.",
          },
        },
        {
          name,
          ac5eOnly: true,
          ac5eChanges: [
            helper.ac5eChange(`optin; ability.str || ability.dex; name=${name}; description=${when}`, 20, "flags.automated-conditions-5e.check.advantage"),
            helper.ac5eChange(`optin; ability.str || ability.dex; name=${name}; description=${when}`, 20, "flags.automated-conditions-5e.save.advantage"),
          ],
          options: { transfer: true, durationSeconds: null, expiry: null, description },
        },
        {
          name,
          ac5eNever: true,
          changes: ["str", "dex"].flatMap((ability) => [
            helper.abilityCheckRollModeChange(ability, helper.ADVANTAGE),
            helper.abilitySaveRollModeChange(ability, helper.ADVANTAGE),
          ]),
          options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying roll.` },
        },
        {
          name: "Mule Mask: Prone",
          activityMatch: MasksOfTheSacredBeasts.PRONE,
          statuses: ["Prone"],
          options: { transfer: false, durationSeconds: null, expiry: null, description: "Knocked prone by the mule mask's wearer." },
        },
      );
    }
    return effects;
  }

  override get override(): IDDBOverrideData {
    return {
      ...(this.masks.includes("Jackal") ? itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]) : {}),
      func: ({ enricher }) => {
        // DDB grants the mule mask's check Advantage against everything; it is against being knocked prone
        dropAutoChanges(enricher.data, ["system.abilities.str.check.roll.mode", "system.abilities.dex.check.roll.mode"]);
      },
    };
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    if (!this.masks.includes("Hawk")) return;
    setItemCastUses(this.data, { unlimited: ["Feather Fall"] });
    setItemCastDetails(this.data, {
      "Feather Fall": {
        activation: { type: "reaction", value: 1, condition: "While wearing the hawk mask: targeting only yourself" },
        range: { value: "", units: "self" },
        target: { affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, prompt: false },
      },
    });
  }

}
