import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Nightmare Flask (The Griffon's Saddlebag: Book Two): the orb's uses are the nightmares it holds, up
 * to 10, starting empty; after a long rest slept with it there is a 25 percent chance it gains one
 * (Nightmare Check, a 1d4 roll; on a 1 Collect Nightmare adds it as a negative spend), no more than
 * one a day.
 * - Throw Flask: an action throws it up to 30 feet, destroying it; each creature within 20 feet of
 *   the point makes a DC 13 Wisdom save (Disadvantage below half its hit points) or falls asleep for
 *   up to 1 minute, and takes 1d10 psychic at the start of each of its turns, for as many turns as
 *   the orb held nightmares, never below 1 hit point (Nightmare Torment).
 * - Dream Ward: when the dream spell targets you, its caster makes a DC 17 Wisdom save or takes 1d10
 *   psychic per nightmare, the flask breaking and the spell failing; on a success the spell works.
 * DDB's two saves (the throw carrying the torment's damage) are replaced.
 */
export default class NightmareFlask extends DDBEnricherData {

  static THROW = "Throw Flask";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dream = itemFeature("Nightmare Check", {
      activationType: "longRest",
      condition: "You finish a long rest in which you slept with the orb on your person: on a 1 the orb collects a nightmare (Collect Nightmare)",
      roll: { formula: "1d4", name: "Nightmare Collected (1)" },
    });
    const collect = itemFeature("Collect Nightmare", {
      condition: "The nightmare check rolls a 1: the orb gains a nightmare (at most 1 every 24 hours, 10 in all)",
    });
    // a nightmare collected is a use gained; the d4 is its own activity, as the gain is spent on use
    foundry.utils.mergeObject(collect.overrides as object, {
      noConsumeTargets: false,
      // a full flask gains nothing, rather than recording a gain the stored count clamps away
      additionalConsumptionTargets: [{ type: "itemUses", target: "", value: "-min(1, @item.uses.spent)", scaling: { mode: "", formula: "" } }],
    });
    return [
      itemProperty(NightmareFlask.THROW, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "13" },
        activationType: "action",
        condition: "Throw the flask at a point you can see: it shatters and is destroyed (delete it after the torment ends). A creature with less than half its hit points left makes the save with Disadvantage",
        range: { value: "30", units: "ft" },
        template: { type: "sphere", size: "20" },
        noeffect: false,
        data: { duration: { value: "1", units: "minute", special: "", override: true } },
      }),
      itemProperty("Nightmare Torment", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["psychic"] })],
        condition: "At the start of each of a sleeper's turns, up to as many turns as the orb held nightmares. It can't reduce a creature below 1 hit point",
        range: { value: null, units: "spec", special: "A creature asleep from the flask" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemProperty("Dream Ward", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "17" },
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "(@item.uses.value)d10", types: ["psychic"] })],
        onSave: "none",
        condition: "The dream spell targets you: its caster saves. On a failure it takes 1d10 psychic per nightmare held, the flask cracks and is destroyed, and the spell fails; on a success the spell takes effect and the flask is unharmed",
        range: { value: null, units: "spec", special: "The caster of the dream spell" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      dream,
      collect,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Nightmare Flask: Asleep",
        activityMatch: NightmareFlask.THROW,
        statuses: ["Unconscious"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Magically asleep and unconscious for up to 1 minute, until you take damage other than psychic damage or someone uses an action to shake or slap you awake. You take 1d10 psychic damage at the start of each of your turns (Nightmare Torment), for as many turns as the flask held nightmares; it can't reduce you below 1 hit point.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "10");
    // a new flask holds no nightmares: the pool starts spent, and a collected one is a negative spend
    return { ...uses, uses: { ...uses.uses, spent: 10 } };
  }

}
