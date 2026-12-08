import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacer } from "../data/RegionBuilders";

const AURA = "Holy Avenger Aura";

// "spells and other magical effects": magical items and features as well as spells
const AC5E_SAVE_CONDITION = "isSpell || isMagical";

/**
 * Every Holy Avenger, legacy and current, whatever weapon it is. While the weapon is drawn the
 * holder and friendly creatures within 10 feet have Advantage on saves against spells and other
 * magical effects, 30 feet for a paladin of 17th level or higher. The aura is an emanation placed
 * from the weapon that applies one effect to the holder and allies inside.
 *
 * dnd5e gives a saving throw no sight of what forced it (the target rolls with its own roll data
 * and nothing about the spell), so no native rule condition can say "against spells". The effect
 * carries the two channels that can: midi's magic resistance flag and an AC5e spell or magic condition.
 * In a world with neither module it is a marker on the token for the table to read.
 */
export default class HolyAvenger extends DDBEnricherData {

  /** The aura's placer and effect name; Nepenthe has the same aura under its own name. */
  get auraName(): string {
    return AURA;
  }

  /** AC5e's save condition for the aura. */
  get ac5eSaveCondition(): string {
    return AC5E_SAVE_CONDITION;
  }

  /** The weapon as the aura's description names it. */
  get auraOwner(): string {
    return "the Holy Avenger";
  }

  /** The aura's emanation placer, sized on the holder's paladin levels. */
  static auraActivity(enricher: DDBEnricherData, name: string): IDDBAdditionalActivity {
    return regionPlacer(name, {
      // attunement is paladin-only, so the class is there; without it the reference reads as 0
      template: { type: "radius", size: `10 + 20 * min(1, floor(@classes.${enricher.classIdentifier("Paladin")}.levels / 17))` },
      // the holder counts as its own ally, so the emanation covers "you and friendly creatures"
      affects: "ally",
      activationType: "special",
      activationCondition: "While holding the drawn weapon",
      duration: { units: "perm" },
      behaviors: [
        DDBEnricherData.BehaviorHelper.applyEffect({ effects: name }),
      ],
    });
  }

  /** The aura's save Advantage effect, through midi's magic resistance and an AC5e condition. */
  static auraEffect(name: string, ac5eCondition: string, owner: string): IDDBEffectHint {
    return {
      name,
      standalone: true,
      midiChanges: [
        DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.magicResistance.all"),
      ],
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(ac5eCondition, 20, "flags.automated-conditions-5e.save.advantage"),
      ],
      options: {
        description: `Advantage on saving throws against spells and other magical effects while within ${owner}'s aura.`,
      },
    };
  }

  /**
   * A DMG firearm record (Holy Avenger Revolver) loads its base firearm's enricher with the aura
   * added, keeping its magazine and Reload activities. The firearm charges only the main attack, but
   * the Fiend or Undead attack keeps the weapon's damage ("an extra 2d10"), so it is a full shot and
   * spends a round too.
   */
  static withFirearm(Firearm: EnricherConstructor): EnricherConstructor {
    // a mixin base must be a plain constructor type; the firearm classes are concrete
    const Base = Firearm as new (...args: ConstructorParameters<EnricherConstructor>) => DDBEnricherData;
    return class HolyAvengerFirearm extends Base {

      override get additionalActivities(): Partial<IDDBAdditionalActivity>[] {
        return [...(super.additionalActivities ?? []), HolyAvenger.auraActivity(this, AURA)];
      }

      override get effects(): IDDBEffectHint[] {
        return [...super.effects, HolyAvenger.auraEffect(AURA, AC5E_SAVE_CONDITION, "the Holy Avenger")];
      }

      override get override(): IDDBOverrideData {
        const base = super.override ?? {};
        return {
          ...base,
          func: (args) => {
            base.func?.(args);
            const system = args.enricher.data.system as { uses?: { max?: string | null }; activities?: Record<string, I5eActivity> };
            if (!system.uses?.max) return;
            for (const activity of Object.values(system.activities ?? {})) {
              const attack = activity as I5eAttackActivity;
              if (activity.type !== "attack" || !(attack.name ?? "").startsWith("Restriction:") || !attack.damage?.includeBase) continue;
              // fresh object: the parser's activities can share their consumption
              attack.consumption = {
                ...attack.consumption,
                targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
              } as I5eActivity["consumption"];
            }
          },
        };
      }

    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [HolyAvenger.auraActivity(this, this.auraName)];
  }

  override get effects(): IDDBEffectHint[] {
    return [HolyAvenger.auraEffect(this.auraName, this.ac5eSaveCondition, this.auraOwner)];
  }

}
