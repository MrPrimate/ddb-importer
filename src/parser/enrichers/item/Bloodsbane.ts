import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

interface IBloodsbaneComponent {
  name: string;
  seconds: number;
  statuses?: string[];
  description: string;
}

/**
 * Bloodsbane (The Illrigger Revised), one record per mixed-in component: a minute's work, with a
 * willing creature's drop of blood, coats one slashing or piercing weapon or up to 5 pieces of such
 * ammunition. A creature hit makes a DC 15 Constitution save or suffers the component's effect (and
 * a seal from an illrigger who gave the blood). Applying spends the oil, which is kept at quantity
 * 0 so the hit's save stays usable. The unmixed oil does nothing until a component is added during
 * a rest, so it has only the coating and is used up as parsed; the family root is not munched.
 */
export default class Bloodsbane extends DDBEnricherData {

  static COAT = "Coat a Weapon";
  static HIT = "Coated Weapon Hit";

  static COMPONENTS: Record<string, IBloodsbaneComponent> = {
    "Mentha arvensis oil": {
      name: "Truthbound",
      seconds: 600,
      description: "Under the effects of the zone of truth spell: the creature can't speak a deliberate lie.",
    },
    "Nightshade oil": {
      name: "Paralyzed",
      seconds: 60,
      statuses: ["paralyzed"],
      description: "Paralyzed.",
    },
    "Bloodhound fur": {
      name: "Hunted",
      seconds: 86400,
      description: "The creature that offered its blood to the oil knows the direction and distance to this creature.",
    },
    "Rose oil": {
      name: "Charmed",
      seconds: 3600,
      statuses: ["charmed"],
      description: "Under the effect of the charm person spell, charmed by the creature that offered its blood to the oil.",
    },
  };

  get component(): IBloodsbaneComponent | undefined {
    const match = (/^Bloodsbane \((.+)\)$/).exec(this.ddbParser?.originalName ?? this.name);
    return match ? Bloodsbane.COMPONENTS[match[1]] : undefined;
  }

  get isUnmixed(): boolean {
    return (this.ddbParser?.originalName ?? this.name) === "Bloodsbane (Unmixed)";
  }

  get isVariant(): boolean {
    return Boolean(this.component) || this.isUnmixed;
  }

  override get type(): IDDBActivityType | null {
    return this.isVariant ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isVariant) return null;
    return {
      name: Bloodsbane.COAT,
      noeffect: true,
      activationType: "minute",
      activationValue: 1,
      activationCondition: this.isUnmixed
        ? "Unmixed: add a component during a short or long rest first, or the oil has no effect"
        : "A willing creature mixes one drop of its blood into the oil; one slashing or piercing weapon or up to 5 pieces of slashing or piercing ammunition",
      overrideActivation: true,
      targetType: "object",
      targetCount: 1,
      overrideTarget: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: { value: "", units: "spec", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.component) return [];
    return [
      itemActivity(Bloodsbane.HIT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        noeffect: false,
        data: {
          save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
          damage: { onSave: "none", parts: [] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: "A creature hit with the coated weapon or ammunition; on a failure it also gains a seal if the blood came from an illrigger (not counted against Baleful Interdict)",
        },
        rangeOverride: { override: true, value: null, units: "spec", special: "" },
        targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const component = this.component;
    if (!component) return [];
    return [{
      name: `Bloodsbane: ${component.name}`,
      activityMatch: Bloodsbane.HIT,
      statuses: component.statuses ?? [],
      options: { transfer: false, durationSeconds: component.seconds, description: component.description },
    }];
  }

  override get override(): IDDBOverrideData | null {
    // only a mixed oil has a follow-up save to keep the empty oil around for
    return this.component ? { spendOwnQuantity: true } : null;
  }

}
