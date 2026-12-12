import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { actionActivation, damagePatch, rangePatch } from "../../data/ActivityShapes";

/**
 * The trapsmith throws one of four traps, each with its own area, damage and consequence, against
 * one shared DC 13 Dexterity save. The parser rolled all four traps' damage on one save. Here the
 * primary is the first trap and each other trap is a save of its own, its numbers read from its
 * text; a creature that succeeds suffers none of the trap's effects.
 */
export default class MakeshiftTrap extends _MonsterFeatureSupport {

  static LABELS = ["Bursting Much-Heavy Net", "Spikes-on-Spikes", "Spring-Loaded Whirly Blades", "Static-Generating Thingamabob"];

  static IDS: Record<string, string> = {
    "Spikes-on-Spikes": "ddbSpikesOnSpike",
    "Spring-Loaded Whirly Blades": "ddbWhirlyBlades1",
    "Static-Generating Thingamabob": "ddbThingamabob01",
  };

  get trapSave(): I5eActivitySave | null {
    return this.save(this.text.split(MakeshiftTrap.LABELS[0])[0]);
  }

  get range(): string | null {
    return this.text.match(/at a point on the ground it can see within (\d+) feet/i)?.[1] ?? null;
  }

  /** The damage and area of one trap, or null when its text is not there. */
  trap(label: string): { parts: I5eDamagePart[]; size: string | null } | null {
    const text = this.optionText(label, MakeshiftTrap.LABELS);
    if (!text) return null;
    return {
      parts: this.damageTokens(text).map((token) => token.part),
      size: text.match(/within (\d+) feet of where the trap lands/i)?.[1] ?? null,
    };
  }

  trapTarget(size: string | null): I5eActivityTarget {
    return _MonsterFeatureSupport.targetWith({ type: "creature" }, size ? { type: "sphere", size } : null);
  }

  override get activity(): IDDBActivityData | null {
    const net = this.trap(MakeshiftTrap.LABELS[0]);
    if (!net || !this.trapSave) return null;
    return {
      name: MakeshiftTrap.LABELS[0],
      primaryOnly: true,
      removeDamageParts: true,
      damageParts: net.parts,
      data: { target: this.trapTarget(net.size), damage: damagePatch({ onSave: "none" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const save = this.trapSave;
    if (!save) return [];
    const range = this.range;
    return MakeshiftTrap.LABELS.slice(1).flatMap((label) => {
      const trap = this.trap(label);
      if (!trap) return [];
      const extra = this.extra(label, MakeshiftTrap.IDS[label], "save", {
        generateSave: true,
        saveOverride: save,
        generateDamage: trap.parts.length > 0,
        damageParts: trap.parts,
        onSave: "none",
        activationOverride: actionActivation(),
        targetOverride: this.trapTarget(trap.size),
        ...(range ? { rangeOverride: rangePatch({ units: "ft", value: range, special: "" }) } : {}),
      });
      // the effects below link to their own trap
      extra.overrides = { noConsumeTargets: true };
      return [extra];
    });
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bursting Much-Heavy Net",
        statuses: ["Restrained"],
        activityMatch: MakeshiftTrap.LABELS[0],
        options: { durationSeconds: 60 },
      },
      {
        name: "Spring-Loaded Whirly Blades: Speed -10 ft",
        changes: [_MonsterFeatureSupport.ChangeHelper.movementBonusChange("-10")],
        activityMatch: MakeshiftTrap.LABELS[2],
        options: { expiry: "turnEnd" },
      },
      {
        name: "Static-Generating Thingamabob",
        statuses: ["Stunned"],
        activityMatch: MakeshiftTrap.LABELS[3],
        options: { expiry: "turnEnd" },
      },
    ];
  }

}
